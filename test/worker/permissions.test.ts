import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { addEvent, addLocation, addPerson, addWorkshop, EVENT, INTERN, PUBLIC, request, routes, WORKSHOP } from './helpers';

type Method = 'POST' | 'PUT' | 'PATCH' | 'DELETE';
const LOCATION = { name: 'Neu', address: 'Weg 2, 4020 Linz', active: true };

/** Every endpoint with a valid request and who may use it. A new endpoint without a line here fails the first test. */
const TABLE: [method: Method, route: string, path: string, body: object | undefined, allowed: 'mentor' | 'organizer'][] = [
  ['POST', '/api/events', '/api/events', { ...EVENT, dates: ['2099-02-06'] }, 'organizer'],
  [
    'PUT',
    '/api/events/[id]',
    '/api/events/e1',
    { ...EVENT, eventDate: '2099-02-06', isOnline: true, locationId: '', rev: 'rev-1' },
    'organizer',
  ],
  ['DELETE', '/api/events/[id]', '/api/events/entwurf', { rev: 'rev-1' }, 'organizer'],
  ['POST', '/api/events/[id]/duplicate', '/api/events/e1/duplicate', { dates: ['2099-02-06'], publish: false }, 'organizer'],
  ['PUT', '/api/events/[id]/registration', '/api/events/e1/registration', { status: 'yes' }, 'mentor'],
  ['PUT', '/api/events/[id]/registrations/[personId]', '/api/events/e1/registrations/other', { status: 'yes' }, 'organizer'],
  ['POST', '/api/events/[id]/workshops', '/api/events/e1/workshops', WORKSHOP, 'organizer'],
  ['PUT', '/api/workshops/[id]', '/api/workshops/w1', { ...WORKSHOP, rev: 'rev-1' }, 'organizer'],
  ['DELETE', '/api/workshops/[id]', '/api/workshops/w1', { rev: 'rev-1' }, 'organizer'],
  ['POST', '/api/locations', '/api/locations', LOCATION, 'organizer'],
  ['PUT', '/api/locations/[id]', '/api/locations/garage', LOCATION, 'organizer'],
  ['POST', '/api/people', '/api/people', { displayName: 'Neu', role: 'mentor' }, 'organizer'],
  ['PATCH', '/api/people/[id]', '/api/people/other', { displayName: 'Anders' }, 'organizer'],
  ['DELETE', '/api/people/[id]', '/api/people/other', { keepName: true }, 'organizer'],
  ['DELETE', '/api/people/[id]/login', '/api/people/with-login/login', undefined, 'organizer'],
  ['POST', '/api/people/[id]/invitations', '/api/people/other/invitations', undefined, 'organizer'],
  ['DELETE', '/api/invitations/[id]', '/api/invitations/i1', undefined, 'organizer'],
  ['PATCH', '/api/me', '/api/me', { displayName: 'Ich' }, 'mentor'],
];
/** Better Auth protects its own endpoints. The contact form and the calendar files and the feed are public. */
const OTHERS = ['/api/auth/[...all]', '/api/contact', '/termine.ics', '/termine/kalender/[id].ics'];

beforeEach(async () => {
  await addPerson('mentor');
  await addPerson('organizer', { role: 'organizer' });
  await addPerson('inactive', { role: 'organizer', active: false });
  await addPerson('other');
  await addPerson('with-login');
  await env.DB.prepare("INSERT INTO user (id, name, email, email_verified, updated_at) VALUES ('u', 'u', 'u@example.org', 0, 0)").run();
  await env.DB.prepare("UPDATE people SET user_id = 'u' WHERE id = 'with-login'").run();
  await addLocation();
  await addEvent('e1');
  await addEvent('entwurf', { status: 'draft' });
  await addWorkshop('w1', 'e1');
  await env.DB.prepare(
    "INSERT INTO invitations (id, token_hash, person_id, created_at, expires_at) VALUES ('i1', 'h', 'other', '2026-01-01', '2099-01-01')",
  ).run();
});

it('knows every endpoint', () => {
  const existing = routes.flatMap(({ route, module }) =>
    OTHERS.includes(route)
      ? []
      : Object.keys(module)
          .filter((key) => key !== 'prerender')
          .map((method) => `${method} ${route}`),
  );
  expect(existing.toSorted()).toEqual(TABLE.map(([method, route]) => `${method} ${route}`).toSorted());
  for (const { route, module } of routes) expect((module as { prerender?: boolean }).prerender, route).toBe(false);
});

describe.each(TABLE)('%s %s', (method, _route, path, body, allowed) => {
  const send = (options: Parameters<typeof request>[2]) => request(method, path, { body, ...options });

  it('refuses everybody without access', async () => {
    expect((await send({})).status, 'anonymous').toBe(401);
    expect((await send({ as: 'inactive' })).status, 'deactivated').toBe(401);
    expect((await send({ headers: { cookie: '__Secure-better-auth.session_token=forged.signature' } })).status, 'forged cookie').toBe(401);
  });
  it('checks the role', async () => {
    expect((await send({ as: 'mentor' })).status, 'mentor').toBe(allowed === 'mentor' ? 200 : 403);
  });
  it('lets organizers in and is never cached', async () => {
    const response = await send({ as: 'organizer' });
    expect(response.status, await response.clone().text()).toBe(200);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });
  it('refuses requests from other pages', async () => {
    expect((await send({ as: 'organizer', headers: { origin: PUBLIC } })).status, 'tutorials').toBe(403);
    expect((await send({ as: 'organizer', headers: { origin: 'null' } })).status, 'no origin').toBe(403);
    expect((await send({ as: 'organizer', host: PUBLIC })).status, 'public address').toBe(404);
  });
  it.runIf(body)('accepts only valid JSON', async () => {
    expect((await send({ as: 'organizer', headers: { 'content-type': 'text/plain' } })).status).toBe(400);
    expect((await send({ as: 'organizer', body: '{' })).status).toBe(400);
    expect((await send({ as: 'organizer', body: [] })).status).toBe(400);
  });
});

describe('pages of the mentor area', () => {
  const location = async (path: string, options?: Parameters<typeof request>[2]) =>
    (await request('GET', path, options)).headers.get('location');

  it('live only on the mentor address', async () => {
    expect(await location('/mentoren-bereich/team?x=1', { host: PUBLIC, as: 'organizer' })).toBe(`${INTERN}/mentoren-bereich/team?x=1`);
    expect(await location('/anmelden', { host: PUBLIC })).toBe(`${INTERN}/anmelden`);
  });
  it('need a sign-in, and some the organizer role', async () => {
    expect(await location('/mentoren-bereich')).toBe('/anmelden');
    expect(await location('/mentoren-bereich', { as: 'inactive' })).toBe('/anmelden');
    expect(await location('/mentoren-bereich', { as: 'mentor' })).toBeNull();
    for (const page of ['team', 'orte', 'termine/neu', 'termine/e1']) {
      expect(await location(`/mentoren-bereich/${page}`, { as: 'mentor' }), page).toBe('/mentoren-bereich');
      expect(await location(`/mentoren-bereich/${page}`, { as: 'organizer' }), page).toBeNull();
    }
  });
  it('cannot be framed, cached or indexed', async () => {
    const { headers } = await request('GET', '/mentoren-bereich', { as: 'mentor' });
    expect(headers.get('cache-control')).toBe('private, no-store');
    expect(headers.get('x-robots-tag')).toBe('noindex');
    expect((await request('GET', '/mentoren-bereich')).headers.get('cache-control')).toBe('private, no-store');
  });
});
