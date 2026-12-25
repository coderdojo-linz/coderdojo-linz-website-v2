import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { APIError, getOAuthState } from 'better-auth/api';
import { type BetterAuthOptions, betterAuth } from 'better-auth/minimal';
import { genericOAuth } from 'better-auth/plugins/generic-oauth';
import { eq } from 'drizzle-orm';
import { env, IS_LOCAL, waitUntil } from './config';
import { db, newId, nowIso, schema } from './db';
import { acceptInvitation, hasOpenInvitation } from './people';
import type { Person } from './schema';

const MICROSOFT_PERSONAL = 'https://login.microsoftonline.com/consumers/oauth2/v2.0';
const { people, user } = schema;

/** The secret part of the invitation link. It travels through the sign-in in an encrypted cookie. */
async function invitationToken(): Promise<string | undefined> {
  const token = (await getOAuthState())?.['invite'];
  return typeof token === 'string' && token ? token : undefined;
}

/** The public name starts as the first name. Mentors can change it. */
const firstName = (name: string) => (name.trim().split(/\s+/)[0] || 'Mentor').slice(0, 60);

export const authOptions = {
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: IS_LOCAL ? ['http://localhost:*'] : [],
  database: drizzleAdapter(db, { provider: 'sqlite', schema }),
  telemetry: { enabled: false },
  session: { expiresIn: 30 * 86_400, disableSessionRefresh: true },
  account: {
    accountLinking: { disableImplicitLinking: true },
    updateAccountOnSignIn: false, // otherwise the provider's tokens are stored at the second sign-in
    storeStateStrategy: 'cookie', // otherwise the invitation token ends up in the database
  },
  // Everybody at a venue shares one address, so the default of 3 sign-ins per 10 seconds is too strict.
  rateLimit: { enabled: true, storage: 'database', customRules: { '/sign-in/social': { window: 60, max: 30 } } },
  advanced: { ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] }, backgroundTasks: { handler: waitUntil } },
  user: {
    /** Decides at every sign-in who gets in. Email addresses never matter here, because they may be unverified. */
    validateUserInfo: async ({ source }) => {
      if (source.method !== 'oauth') return { error: 'method_not_allowed' };
      if (source.action === 'link-account') return { error: 'linking_disabled' };
      const { providerId, profile } = source.oauth ?? {};
      if (providerId === 'microsoft') {
        const { tid, groups } = (profile ?? {}) as { tid?: string; groups?: string[] };
        if (tid !== env.CLUB_TENANT_ID || !groups?.includes(env.MENTOR_GROUP_ID)) return { error: 'not_in_mentor_group' };
      }
      if (source.action !== 'create-user') return undefined;
      const token = await invitationToken();
      if (token) return (await hasOpenInvitation(token)) ? undefined : { error: 'invitation_invalid' };
      return providerId === 'microsoft' ? undefined : { error: 'invitation_required' };
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (created) => ({ data: { ...created, image: null } }), // Google and GitHub send a profile picture
        after: async (created, ctx) => {
          try {
            const token = await invitationToken();
            if (token) {
              if (!(await acceptInvitation(token, created.id))) throw new Error('invitation is not open any more');
            } else if (ctx?.params?.['id'] === 'microsoft') {
              const now = nowIso();
              await db.insert(people).values({
                id: newId(),
                userId: created.id,
                displayName: firstName(created.name),
                fullName: created.name,
                createdAt: now,
                updatedAt: now,
              });
            } else {
              throw new Error('neither invited nor a group member');
            }
          } catch {
            // D1 has no transaction that spans Better Auth's statements. A login without a person would be locked out
            // for good, so it is removed again.
            await db.delete(user).where(eq(user.id, created.id));
            throw new APIError('FORBIDDEN', { code: 'sign_in_incomplete', message: 'sign_in_incomplete' });
          }
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const [person] = await db.select({ active: people.active }).from(people).where(eq(people.userId, session.userId));
          if (!person?.active) throw new APIError('FORBIDDEN', { code: 'access_removed', message: 'access_removed' });
          return { data: { ...session, ipAddress: null, userAgent: null } };
        },
      },
    },
    account: { create: { before: async (account) => ({ data: { ...account, accessToken: null, refreshToken: null, idToken: null } }) } },
  },
  // A provider without a client id is not registered. The sign-in page shows only the registered ones.
  socialProviders: {
    ...(env.ENTRA_CLIENT_ID && {
      microsoft: {
        clientId: env.ENTRA_CLIENT_ID,
        clientSecret: env.ENTRA_CLIENT_SECRET,
        tenantId: env.CLUB_TENANT_ID,
        disableDefaultScope: true,
        scope: ['openid', 'profile', 'email'],
        disableProfilePhoto: true,
        disableIdTokenSignIn: true,
        prompt: 'select_account',
        mapProfileToUser: (profile: { email?: string; oid?: string }) => ({
          email: profile.email ?? `${profile.oid}@entra.placeholder.invalid`,
        }),
      },
    }),
    ...(env.GOOGLE_CLIENT_ID && {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        disableIdTokenSignIn: true,
        prompt: 'select_account',
      },
    }),
    ...(env.GITHUB_CLIENT_ID && {
      github: {
        clientId: env.GITHUB_CLIENT_ID,
        clientSecret: env.GITHUB_CLIENT_SECRET,
        disableDefaultScope: true, // the default also asks for private profile data
        scope: ['user:email'],
        prompt: 'select_account',
      },
    }),
  },
  plugins: [
    genericOAuth({
      config: env.MICROSOFT_CLIENT_ID
        ? [
            {
              // Personal Microsoft accounts need a registration of their own. The addresses are written out, because a
              // discovery address is skipped when Better Auth loads together with the Worker.
              providerId: 'microsoft-personal',
              clientId: env.MICROSOFT_CLIENT_ID,
              clientSecret: env.MICROSOFT_CLIENT_SECRET,
              authorizationUrl: `${MICROSOFT_PERSONAL}/authorize`,
              tokenUrl: `${MICROSOFT_PERSONAL}/token`,
              userInfoUrl: 'https://graph.microsoft.com/oidc/userinfo',
              scopes: ['openid', 'profile', 'email'],
              pkce: true,
              prompt: 'select_account',
              // Microsoft sends "sub", Better Auth looks for "id". Without this line every sign-in fails.
              accountSubject: ({ profile }) => String(profile['sub']),
              mapProfileToUser: (profile) => ({ email: profile['email'] ?? `${profile['sub']}@ms-personal.placeholder.invalid` }),
            },
          ]
        : [],
    }),
  ],
  onAPIError: { errorURL: '/anmelden' },
} satisfies BetterAuthOptions;

export const auth = betterAuth(authOptions);

export const PROVIDERS = [
  { id: 'microsoft', label: 'Vereinskonto (Microsoft)', club: true, enabled: !!env.ENTRA_CLIENT_ID },
  { id: 'microsoft-personal', label: 'Privates Microsoft-Konto', club: false, enabled: !!env.MICROSOFT_CLIENT_ID },
  { id: 'google', label: 'Google', club: false, enabled: !!env.GOOGLE_CLIENT_ID },
  { id: 'github', label: 'GitHub', club: false, enabled: !!env.GITHUB_CLIENT_ID },
].filter((provider) => provider.enabled);

/** The signed-in, active person or undefined. The only access check of the application, made on every request. */
export async function currentPerson(headers: Headers): Promise<Person | undefined> {
  if (!headers.get('cookie')?.includes('session_token')) return undefined;
  const session = await auth.api.getSession({ headers });
  if (!session) return undefined;
  const [person] = await db.select().from(people).where(eq(people.userId, session.user.id));
  return person?.active ? person : undefined;
}
