import { UnsecuredJWT } from 'jose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../src/lib/config';
import { addPerson, count, INTERN, request } from './helpers';

type Provider = 'microsoft' | 'microsoft-personal' | 'google' | 'github';
interface Account {
  id: string;
  name?: string;
  email?: string | undefined;
  tid?: string;
  groups?: string[];
}

const PICTURE = 'https://pictures.example/nora';

/** Answers for the provider in the format it really uses. */
function mockProvider(provider: Provider, account: Account) {
  const now = Math.floor(Date.now() / 1000);
  const name = account.name ?? 'Test Person';
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = input instanceof Request ? input.url : String(input);
    const tokens = {
      access_token: 'secret-access',
      refresh_token: 'secret-refresh',
      token_type: 'Bearer',
      expires_in: 3600,
      scope: 'openid',
    };
    if (/\/token$|access_token$/.test(url.split('?')[0] ?? '')) {
      if (provider === 'github') return Response.json({ ...tokens, scope: 'user:email' });
      const claims =
        provider === 'google'
          ? {
              iss: 'https://accounts.google.com',
              sub: account.id,
              name,
              email: account.email,
              email_verified: true,
              given_name: name,
              picture: PICTURE,
            }
          : {
              iss: `https://login.microsoftonline.com/${account.tid}/v2.0`,
              sub: account.id,
              oid: account.id,
              tid: account.tid,
              groups: account.groups,
              name,
              email: account.email,
            };
      return Response.json({ ...tokens, id_token: new UnsecuredJWT({ ...claims, aud: 'x', iat: now, exp: now + 3600 }).encode() });
    }
    // Microsoft sends "sub" and no "id".
    if (url.startsWith('https://graph.microsoft.com/oidc/userinfo')) return Response.json({ sub: account.id, name, email: account.email });
    if (url === 'https://api.github.com/user')
      return Response.json({ id: Number(account.id), login: 'x', name, email: account.email ?? null, avatar_url: PICTURE });
    if (url === 'https://api.github.com/user/emails')
      return Response.json(account.email ? [{ email: account.email, primary: true, verified: true }] : []);
    throw new Error(`unexpected request to ${url}`);
  });
}

/** The whole way: our button, the provider, and back. */
async function signInWith(provider: Provider, account: Account, invite?: string) {
  mockProvider(provider, account);
  const start = await request('POST', '/api/auth/sign-in/social', {
    body: { provider, callbackURL: '/mentoren-bereich', errorCallbackURL: '/anmelden', ...(invite && { additionalData: { invite } }) },
    headers: { 'cf-connecting-ip': '192.0.2.1' },
  });
  expect(start.status, await start.clone().text()).toBe(200);
  const { url } = (await start.json()) as { url: string };
  const cookie = start.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  const state = new URL(url).searchParams.get('state');
  const end = await request('GET', `/api/auth/callback/${provider}?code=abc&state=${encodeURIComponent(state ?? '')}`, {
    headers: { cookie, 'cf-connecting-ip': '192.0.2.1' },
  });
  const target = new URL(end.headers.get('location') ?? '/none', INTERN);
  const session = end.headers
    .getSetCookie()
    .find((c) => c.includes('session_token=') && !c.includes('session_token=;'))
    ?.split(';')[0];
  return { authorize: new URL(url), path: target.pathname, error: target.searchParams.get('error'), session, headers: end.headers };
}

const member = {
  id: 'club-1',
  name: 'Mia Mentorin',
  email: 'mia@example.org',
  tid: env.CLUB_TENANT_ID,
  groups: ['other', env.MENTOR_GROUP_ID],
};

async function invite(personId: string) {
  const response = await request('POST', `/api/people/${personId}/invitations`, { as: 'organizer' });
  expect(response.status).toBe(200);
  const { url } = (await response.json()) as { url: string };
  return url.split('#')[1] ?? '';
}
const pageStatus = async (session: string | undefined) =>
  (await request('GET', '/mentoren-bereich', { headers: { cookie: session ?? '' } })).status;
const nobodyNew = async () => expect([await count('user', "id <> 'user-organizer'"), await count('account')]).toEqual([0, 0]);

beforeEach(async () => {
  await addPerson('organizer', { role: 'organizer' });
});

describe('club account', () => {
  it('gets in as a mentor when it belongs to the group', async () => {
    const result = await signInWith('microsoft', member);
    expect(result).toMatchObject({ path: '/mentoren-bereich', error: null });
    expect(await pageStatus(result.session)).toBe(200);
    expect(await env.DB.prepare("SELECT display_name, full_name, role FROM people WHERE id <> 'organizer'").first()).toEqual({
      display_name: 'Mia',
      full_name: 'Mia Mentorin',
      role: 'mentor',
    });
  });
  it('asks only the club tenant, and works without an email address', async () => {
    const result = await signInWith('microsoft', { ...member, email: undefined });
    expect(result.authorize.pathname).toBe(`/${env.CLUB_TENANT_ID}/oauth2/v2.0/authorize`);
    expect(result.error).toBeNull();
  });
  it.each([
    ['another group', { ...member, groups: ['other'] }],
    ['no group list', { id: 'club-1', email: 'mia@example.org', tid: env.CLUB_TENANT_ID }],
    ['another tenant', { ...member, tid: 'other' }],
  ])('is refused with %s', async (_, account) => {
    expect(await signInWith('microsoft', account)).toMatchObject({ path: '/anmelden', error: 'not_in_mentor_group', session: undefined });
    await nobodyNew();
  });
  it('checks the group again at every sign-in', async () => {
    await signInWith('microsoft', member);
    expect(await signInWith('microsoft', { ...member, groups: [] })).toMatchObject({ error: 'not_in_mentor_group', session: undefined });
  });
  it('connects to an existing person through an invitation instead of creating a second one', async () => {
    await addPerson('mia', { displayName: 'Mimi', role: 'organizer' });
    const result = await signInWith('microsoft', member, await invite('mia'));
    expect(result.error).toBeNull();
    expect(await count('people')).toBe(2);
    expect(await count('people', "id = 'mia' AND user_id IS NOT NULL AND display_name = 'Mimi'")).toBe(1);
  });
  it('is refused with an old invitation, so that no second person appears', async () => {
    expect((await signInWith('microsoft', member, 'x'.repeat(43))).error).toBe('invitation_invalid');
    expect(await count('people')).toBe(1);
    await nobodyNew();
  });
});

describe('private accounts', () => {
  it.each(['microsoft-personal', 'google', 'github'] as const)('%s: invitation, then sign-in without a link', async (provider) => {
    await addPerson('nora');
    const account = { id: '4711', email: 'nora@example.org' };
    expect((await signInWith(provider, account)).error, 'not invited').toBe('invitation_required');
    await nobodyNew();
    const first = await signInWith(provider, account, await invite('nora'));
    expect(first).toMatchObject({ path: '/mentoren-bereich', error: null });
    expect(await pageStatus(first.session)).toBe(200);
    const second = await signInWith(provider, account);
    expect(second.error).toBeNull();
    expect(await pageStatus(second.session)).toBe(200);
    expect(await count('user', "id <> 'user-organizer'")).toBe(1);
    expect(await count('user', 'image IS NOT NULL'), 'no profile picture').toBe(0);
  });
  it('github is asked only for the email address and lets people choose the account', async () => {
    const { authorize } = await signInWith('github', { id: '1', email: 'a@example.org' });
    expect(Object.fromEntries(authorize.searchParams)).toMatchObject({ scope: 'user:email', prompt: 'select_account' });
  });
  it('microsoft-personal works without an email address', async () => {
    await addPerson('nora');
    expect((await signInWith('microsoft-personal', { id: '4711' }, await invite('nora'))).error).toBeNull();
  });
  it('an invitation works once', async () => {
    await addPerson('nora');
    const link = await invite('nora');
    expect((await signInWith('github', { id: '1', email: 'a@example.org' }, link)).error).toBeNull();
    expect((await signInWith('github', { id: '2', email: 'b@example.org' }, link)).error).toBe('invitation_invalid');
    expect(await count('people', "id = 'nora'")).toBe(1);
  });
  it('a new link replaces the old one, and expired or revoked links fail', async () => {
    await addPerson('nora');
    const old = await invite('nora');
    const expired = await invite('nora');
    expect((await signInWith('github', { id: '1', email: 'a@example.org' }, old)).error).toBe('invitation_invalid');
    await env.DB.prepare("UPDATE invitations SET expires_at = '2026-01-01T00:00:00.000Z'").run();
    expect((await signInWith('github', { id: '1', email: 'a@example.org' }, expired)).error).toBe('invitation_invalid');
    const revoked = await invite('nora');
    const id = await env.DB.prepare('SELECT id FROM invitations WHERE revoked_at IS NULL').first<string>('id');
    expect((await request('DELETE', `/api/invitations/${id}`, { as: 'organizer' })).status).toBe(200);
    expect((await signInWith('github', { id: '1', email: 'a@example.org' }, revoked)).error).toBe('invitation_invalid');
    await nobodyNew();
  });
  it('a second link cannot take over somebody with a login', async () => {
    await addPerson('nora');
    await signInWith('github', { id: '1', email: 'a@example.org' }, await invite('nora'));
    expect((await request('POST', '/api/people/nora/invitations', { as: 'organizer' })).status).toBe(409);
  });
  it('the same email address at another provider opens nothing', async () => {
    await addPerson('nora');
    await signInWith('github', { id: '1', email: 'nora@example.org' }, await invite('nora'));
    const result = await signInWith('google', { id: '2', email: 'nora@example.org' });
    expect(result.error).toBe('account_not_linked');
    expect(result.session).toBeUndefined();
    expect(await count('account')).toBe(1);
  });
});

it('an interrupted first sign-in can be repeated', async () => {
  await addPerson('nora');
  const link = await invite('nora');
  // The person cannot be connected, as if the database had failed in between.
  await env.DB.prepare(
    "CREATE TRIGGER broken BEFORE UPDATE OF user_id ON people WHEN NEW.user_id IS NOT NULL BEGIN SELECT RAISE(ABORT, 'broken'); END",
  ).run();
  const failed = await signInWith('github', { id: '1', email: 'a@example.org' }, link);
  await env.DB.prepare('DROP TRIGGER broken').run();
  expect(failed.session).toBeUndefined();
  expect(failed).toMatchObject({ path: '/anmelden', error: 'sign_in_incomplete' });
  await nobodyNew();
  expect((await signInWith('github', { id: '1', email: 'a@example.org' }, link)).error).toBeNull();
});

it('stores no provider tokens, addresses or browsers, also not at the second sign-in', async () => {
  await signInWith('microsoft', member);
  await signInWith('microsoft', member);
  expect(await count('session')).toBe(2);
  expect(await count('session', 'ip_address IS NOT NULL OR user_agent IS NOT NULL')).toBe(0);
  expect(await count('account', 'access_token IS NOT NULL OR refresh_token IS NOT NULL OR id_token IS NOT NULL')).toBe(0);
});

it('deactivating somebody works on the next request and stops new sign-ins', async () => {
  const { session } = await signInWith('microsoft', member);
  const id = await env.DB.prepare("SELECT id FROM people WHERE id <> 'organizer'").first<string>('id');
  await request('PATCH', `/api/people/${id}`, { as: 'organizer', body: { active: false } });
  expect(await pageStatus(session)).toBe(302);
  expect(await signInWith('microsoft', member)).toMatchObject({ path: '/anmelden', error: 'access_removed', session: undefined });
});

it('offers no other ways to sign in or change an account', async () => {
  const body = { email: 'x@example.org', password: 'long-enough-password', name: 'x' };
  for (const path of ['sign-up/email', 'sign-in/email', 'link-social', 'update-user', 'delete-user', 'change-email']) {
    const response = await request('POST', `/api/auth/${path}`, { body });
    expect(response.status, path).toBeGreaterThanOrEqual(400);
  }
  await nobodyNew();
});

it('never redirects to a foreign page after the sign-in', async () => {
  const response = await request('POST', '/api/auth/sign-in/social', {
    body: { provider: 'github', callbackURL: 'https://evil.example.com/' },
  });
  expect(response.status).toBe(403);
});
