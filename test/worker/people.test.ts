import { beforeEach, expect, it } from 'vitest';
import { env } from '../../src/lib/config';
import { addEvent, addPerson, addWorkshop, count, errorOf, request, signIn } from './helpers';

beforeEach(async () => {
  await addPerson('olga', { role: 'organizer' });
  await addPerson('emil', { role: 'organizer' }); // no login
  await addPerson('mia', { displayName: 'Mia' });
});

const demote = (id: string, as: string) => request('PATCH', `/api/people/${id}`, { as, body: { role: 'mentor' } });

it('protects the last organizer who can sign in, in every way', async () => {
  const attempts = [
    () => demote('olga', 'olga'),
    () => request('PATCH', '/api/people/olga', { as: 'olga', body: { active: false } }),
    () => request('DELETE', '/api/people/olga/login', { as: 'olga' }),
    () => request('DELETE', '/api/people/olga', { as: 'olga', body: { keepName: true } }),
  ];
  for (const attempt of attempts) expect((await errorOf(await attempt())).message).toContain('letzte Person');
  expect(await count('people', "id = 'olga' AND role = 'organizer' AND active = 1 AND user_id IS NOT NULL")).toBe(1);
  // Emil has the role, but could not open the door for anybody. With a login he can.
  await signIn('emil');
  expect((await demote('olga', 'olga')).status).toBe(200);
});

it('two organizers cannot remove each other at the same time', async () => {
  await signIn('olga');
  await signIn('emil');
  const results = await Promise.all([demote('emil', 'olga'), demote('olga', 'emil')]);
  expect(results.filter((r) => r.status === 200)).toHaveLength(1);
  expect(await count('people', "role = 'organizer' AND active = 1 AND user_id IS NOT NULL")).toBe(1);
});

it('a new role counts from the next request on', async () => {
  const create = () => request('POST', '/api/people', { as: 'mia', body: { displayName: 'Neu', role: 'mentor' } });
  expect((await create()).status).toBe(403);
  await request('PATCH', '/api/people/mia', { as: 'olga', body: { role: 'organizer' } });
  expect((await create()).status).toBe(200);
});

it('people change only their own public name', async () => {
  await request('PATCH', '/api/me', { as: 'mia', body: { displayName: ' Mimi ', role: 'organizer', active: false } });
  expect(await env.DB.prepare("SELECT display_name, role, active FROM people WHERE id = 'mia'").first()).toEqual({
    display_name: 'Mimi',
    role: 'mentor',
    active: 1,
  });
});

it.each([
  [true, [{ person_id: null, guest_name: 'Mia' }]],
  [false, []],
])('deleting a person removes login and answers; name kept on workshops: %s', async (keepName, mentors) => {
  await signIn('mia');
  await addEvent('e1');
  await addWorkshop('w1', 'e1');
  await env.DB.prepare("INSERT INTO workshop_mentors VALUES ('w1', 0, 'mia', NULL)").run();
  await env.DB.prepare("INSERT INTO registrations VALUES ('e1', 'mia', 'yes', NULL, '2026-01-01', 'mia')").run();
  expect((await request('DELETE', '/api/people/mia', { as: 'olga', body: { keepName } })).status).toBe(200);
  expect(await count('people', "id = 'mia'")).toBe(0);
  expect(await count('user', "id = 'user-mia'")).toBe(0);
  expect(await count('session', "user_id = 'user-mia'")).toBe(0);
  expect(await count('registrations')).toBe(0);
  expect((await env.DB.prepare('SELECT person_id, guest_name FROM workshop_mentors').all()).results).toEqual(mentors);
});

it('resetting a login keeps the person and the answers', async () => {
  await signIn('mia');
  await addEvent('e1');
  await env.DB.prepare("INSERT INTO registrations VALUES ('e1', 'mia', 'yes', NULL, '2026-01-01', 'mia')").run();
  expect((await request('DELETE', '/api/people/mia/login', { as: 'olga' })).status).toBe(200);
  expect(await count('people', "id = 'mia' AND user_id IS NULL")).toBe(1);
  expect(await count('registrations')).toBe(1);
  expect((await request('PATCH', '/api/me', { as: 'mia', body: { displayName: 'x' } })).status).toBe(401);
});

it('stores invitation links only as a hash', async () => {
  const { url } = (await (await request('POST', '/api/people/mia/invitations', { as: 'olga' })).json()) as { url: string };
  const token = url.split('#')[1] ?? '';
  expect(url).toMatch(/^https:\/\/intern\.example\.org\/einladung#[\w-]{43}$/);
  const row = await env.DB.prepare('SELECT * FROM invitations').first();
  expect(JSON.stringify(row)).not.toContain(token);
  expect((row as { token_hash: string }).token_hash).toMatch(/^[0-9a-f]{64}$/);
});
