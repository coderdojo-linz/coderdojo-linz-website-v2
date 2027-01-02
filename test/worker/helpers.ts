import type { APIContext, APIRoute } from 'astro';
import { env } from '../../src/lib/config';
import { db, newId, nowIso, schema } from '../../src/lib/db';
import { onRequest } from '../../src/middleware';

export const INTERN = 'https://intern.example.org';
export const PUBLIC = 'https://linz.example.org';

type Methods = Partial<Record<'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', APIRoute>>;
export const routes = Object.entries(
  import.meta.glob<Methods>(['/src/pages/api/**/*.ts', '/src/pages/termine.ics.ts', '/src/pages/termine/**/*.ts'], { eager: true }),
).map(([file, module]) => {
  const route = file.replace('/src/pages', '').replace(/(\/index)?\.ts$/, '');
  const names = [...route.matchAll(/\[(?:\.\.\.)?(\w+)\]/g)].map((m) => m[1] ?? '');
  const pattern = new RegExp(`^${route.replace(/\[\.\.\.\w+\]/g, '(.+)').replace(/\[\w+\]/g, '([^/]+)')}$`);
  return { route, names, pattern, module };
});

const cookies = new Map<string, string>();
export const clearCookies = () => cookies.clear();

/** Creates a login for a person and returns the session cookie, signed the way Better Auth does it. */
export async function signIn(personId: string): Promise<string> {
  const known = cookies.get(personId);
  if (known) return known;
  const [userId, token, now] = [`user-${personId}`, newId(), new Date()];
  await db
    .insert(schema.user)
    .values({ id: userId, name: personId, email: `${personId}@example.org`, emailVerified: false, createdAt: now, updatedAt: now });
  await env.DB.prepare('UPDATE people SET user_id = ? WHERE id = ?').bind(userId, personId).run();
  await db.insert(schema.session).values({ id: newId(), token, userId, expiresAt: new Date('2099-12-31'), createdAt: now, updatedAt: now });
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(env.BETTER_AUTH_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(token))).toBase64();
  const cookie = `__Secure-better-auth.session_token=${encodeURIComponent(`${token}.${signature}`)}`;
  cookies.set(personId, cookie);
  return cookie;
}

export interface Options {
  as?: string;
  body?: unknown;
  host?: string;
  headers?: Record<string, string>;
}

/** Sends a request through the middleware to the endpoint, like the deployed Worker. */
export async function request(
  method: keyof Methods,
  path: string,
  { as, body, host = INTERN, headers = {} }: Options = {},
): Promise<Response> {
  const url = new URL(path, host);
  const init: RequestInit = {
    method,
    headers: {
      origin: host,
      ...(as && { cookie: await signIn(as) }),
      ...(body !== undefined && { 'content-type': 'application/json' }),
      ...headers,
    },
  };
  if (body !== undefined)
    init.body = typeof body === 'string' || body instanceof FormData || body instanceof URLSearchParams ? body : JSON.stringify(body);
  const req = new Request(url, init);
  const found = routes.map((r) => ({ ...r, match: r.pattern.exec(url.pathname) })).find((r) => r.match);
  const params = Object.fromEntries((found?.names ?? []).map((name, i) => [name, found?.match?.[i + 1]]));
  const context = { request: req, url, params, locals: {}, isPrerendered: false, clientAddress: '192.0.2.1' } as unknown as APIContext;
  const handler = found?.module[method];
  const response = await onRequest(context, async () =>
    handler ? await handler(context) : new Response('page', { status: found ? 405 : 200 }),
  );
  return response as Response;
}

export async function errorOf(response: Response) {
  return ((await response.json()) as { error: { code: string; message: string; fields?: Record<string, string> } }).error;
}

type Row<T extends { $inferInsert: object }> = Partial<T['$inferInsert']>;
const stamp = () => ({ createdAt: nowIso(), updatedAt: nowIso() });

export const addPerson = (id: string, row: Row<typeof schema.people> = {}) =>
  db.insert(schema.people).values({ id, displayName: id, ...stamp(), ...row });
export const addLocation = (id = 'garage') => db.insert(schema.locations).values({ id, name: id, address: 'Weg 1, 4020 Linz' });
export const addEvent = (id: string, row: Row<typeof schema.events> = {}) =>
  db.insert(schema.events).values({ id, eventDate: '2099-01-09', isOnline: true, status: 'published', rev: 'rev-1', ...stamp(), ...row });
export const addWorkshop = (id: string, eventId: string, row: Row<typeof schema.workshops> = {}) =>
  db.insert(schema.workshops).values({
    id,
    eventId,
    shortCode: id,
    title: id,
    startTime: '16:00',
    endTime: '17:00',
    mode: 'online',
    rev: 'rev-1',
    ...stamp(),
    ...row,
  });
export const count = async (table: string, where = '1=1') =>
  (await env.DB.prepare(`SELECT count(*) AS n FROM ${table} WHERE ${where}`).first<number>('n')) ?? 0;

export const EVENT = {
  startTime: '16:00',
  endTime: '18:00',
  title: '',
  locationId: 'garage',
  otherLocation: null,
  isOnline: false,
  status: 'published',
  mentorsOnly: false,
  signupUrl: '',
  publicNote: '',
  cancelReason: '',
  internalNote: '',
};
export const WORKSHOP = {
  shortCode: 'Scratch',
  title: 'Scratch',
  startTime: '16:00',
  endTime: '17:00',
  mode: 'online',
  joinUrl: 'https://example.org/join',
  targetAudience: '',
  description: '',
  prerequisites: '',
  cancelled: false,
  mentors: [],
};
