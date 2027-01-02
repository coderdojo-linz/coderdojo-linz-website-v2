import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../src/lib/config';
import { listAnswers, listPublic } from '../../src/lib/events';
import { addEvent, addLocation, addPerson, addWorkshop, count, EVENT, errorOf, request, WORKSHOP } from './helpers';

beforeEach(async () => {
  await addPerson('olga', { role: 'organizer', displayName: 'Olga' });
  await addPerson('emil', { role: 'organizer', displayName: 'Emil' });
  await addPerson('mia', { displayName: 'Mia' });
  await addLocation();
});
const at = (iso: string) => vi.setSystemTime(new Date(iso));

const create = (body: object) => request('POST', '/api/events', { as: 'olga', body: { ...EVENT, ...body } });
const answer = (event: string, status = 'yes', extra: object = {}) =>
  request('PUT', `/api/events/${event}/registration`, { as: 'mia', body: { status, ...extra } });

describe('creating events', () => {
  it('saves up to 30 dates at once', async () => {
    const dates = Array.from({ length: 30 }, (_, i) => `2099-03-${String(i + 1).padStart(2, '0')}`);
    expect((await create({ dates })).status).toBe(200);
    expect(await count('events', "status = 'published' AND start_time = '16:00' AND title IS NULL")).toBe(30);
    expect((await create({ dates: [...dates, '2099-03-31'] })).status).toBe(400);
  });
  it.each<[object, string]>([
    [{ dates: ['2099-02-30'] }, 'dates.0'],
    [{ dates: [''] }, 'dates.0'],
    [{ dates: ['2099-01-01', '2099-01-01'] }, 'dates'],
    [{ endTime: '' }, 'endTime'],
    [{ endTime: '15:00' }, 'endTime'],
    [{ startTime: '24:00' }, 'startTime'],
    [{ locationId: '' }, 'locationId'],
    [{ locationId: 'unknown' }, 'locationId'],
    [{ isOnline: true }, 'locationId'],
    [{ isOnline: true, locationId: '', otherLocation: 'Café' }, 'locationId'],
    [{ otherLocation: 'Café' }, 'locationId'],
    [{ locationId: '', otherLocation: ' ' }, 'otherLocation'],
    [{ locationId: '', otherLocation: 'x'.repeat(201) }, 'otherLocation'],
    [{ signupUrl: 'http://example.org' }, 'signupUrl'],
    [{ signupUrl: 'javascript:alert(1)' }, 'signupUrl'],
    [{ title: 'x'.repeat(121) }, 'title'],
  ])('explains what is wrong with %j', async (body, field) => {
    const response = await create({ dates: ['2099-01-01'], ...body });
    expect(response.status).toBe(400);
    expect(Object.keys((await errorOf(response)).fields ?? {})).toContain(field);
    expect(await count('events')).toBe(0);
  });
  it('saves meetings that are only for the mentors', async () => {
    expect((await create({ dates: ['2099-01-01', '2099-01-02'], mentorsOnly: true })).status).toBe(200);
    expect(await count('events', "status = 'published' AND mentors_only = 1")).toBe(2);
    expect(await listPublic()).toEqual([]);
  });
  it('allows drafts and meetings of the mentors without a place', async () => {
    expect((await create({ dates: ['2099-01-01'], locationId: '', status: 'draft' })).status).toBe(200);
    expect((await create({ dates: ['2099-01-01'], locationId: '', mentorsOnly: true })).status).toBe(200);
    expect(await count('events', "status = 'published'")).toBe(1);
  });
  it('shows a place that is not in the list', async () => {
    expect((await create({ dates: ['2099-01-01'], locationId: '', otherLocation: ' Café, Weg 2 ' })).status).toBe(200);
    expect((await listPublic())[0]).toMatchObject({ otherLocation: 'Café, Weg 2', location: null });
  });
});

describe('changing events', () => {
  beforeEach(() => addEvent('e1', { isOnline: false, locationId: 'garage', startTime: '16:00', endTime: '18:00' }));
  const save = (as: string, body: object) =>
    request('PUT', '/api/events/e1', { as, body: { ...EVENT, eventDate: '2099-01-09', rev: 'rev-1', ...body } });

  it('refuses the second of two editors and names the first', async () => {
    expect((await save('emil', { title: 'Von Emil' })).status).toBe(200);
    const second = await save('olga', { title: 'Von Olga' });
    expect(second.status).toBe(409);
    expect((await errorOf(second)).message).toContain('Emil');
    expect(await env.DB.prepare('SELECT title FROM events').first('title')).toBe('Von Emil');
  });
  it('cancels with a public reason, and can take it back', async () => {
    expect((await errorOf(await save('olga', { status: 'cancelled' }))).fields).toHaveProperty('cancelReason');
    const { rev } = (await (await save('olga', { status: 'cancelled', cancelReason: 'Krank' })).json()) as { rev: string };
    expect((await listPublic())[0]).toMatchObject({ cancelled: true, cancelReason: 'Krank' });
    expect((await answer('e1')).status).toBe(409);
    await save('olga', { rev, cancelReason: 'Krank' });
    expect((await listPublic())[0]).toMatchObject({ cancelled: false, cancelReason: null });
  });
  it('takes an event off the website when it becomes a meeting of the mentors, and puts it back', async () => {
    const { rev } = (await (await save('olga', { mentorsOnly: true })).json()) as { rev: string };
    expect(await listPublic()).toEqual([]);
    expect((await answer('e1')).status).toBe(200);
    expect((await save('olga', { rev })).status).toBe(200);
    expect(await listPublic()).toHaveLength(1);
  });
  it('refuses a form that does not say who may see the event', async () => {
    expect((await save('olga', { mentorsOnly: undefined })).status).toBe(400);
  });
  it('keeps answers when an event moves, and says whom to ask', async () => {
    await answer('e1', 'maybe');
    const moved = await (await save('olga', { eventDate: '2099-01-16' })).json();
    expect(moved).toMatchObject({ moved: true, affected: [{ name: 'Mia', status: 'maybe' }] });
    expect(await count('registrations')).toBe(1);
  });
  it('does not ask anybody when only a text changes', async () => {
    await answer('e1');
    expect(await (await save('olga', { title: 'Neu' })).json()).toMatchObject({ moved: false, affected: [] });
  });
  it('asks whom to tell when a free text place changes', async () => {
    const { rev } = (await (await save('olga', { locationId: '', otherLocation: 'Café' })).json()) as { rev: string };
    expect(await (await save('olga', { rev, locationId: '', otherLocation: 'Park' })).json()).toMatchObject({ moved: true });
  });
  it('a meeting of the mentors needs a place before it becomes public', async () => {
    const { rev } = (await (await save('olga', { mentorsOnly: true, locationId: '' })).json()) as { rev: string };
    expect((await errorOf(await save('olga', { rev, locationId: '' }))).fields).toHaveProperty('locationId');
    expect(await listPublic()).toEqual([]);
  });
  it('deletes drafts and cancelled events with everything that belongs to them, but no published ones', async () => {
    const remove = (id: string, rev = 'rev-1') => request('DELETE', `/api/events/${id}`, { as: 'olga', body: { rev } });
    await addWorkshop('w1', 'e1');
    await answer('e1');
    expect((await remove('e1')).status).toBe(409);
    await save('olga', { status: 'cancelled', cancelReason: 'Test' });
    // Somebody changed it in the meantime.
    expect((await remove('e1')).status).toBe(409);
    expect([await count('events'), await count('registrations'), await count('workshops')]).toEqual([1, 1, 1]);
    const rev = await env.DB.prepare('SELECT rev FROM events').first<string>('rev');
    expect((await remove('e1', rev ?? '')).status).toBe(200);
    await addEvent('draft', { status: 'draft' });
    expect((await remove('draft')).status).toBe(200);
    expect([await count('events'), await count('registrations'), await count('workshops')]).toEqual([0, 0, 0]);
  });
  it('an event with workshops on site cannot become an online event', async () => {
    await addWorkshop('w1', 'e1', { mode: 'in_person' });
    expect((await save('olga', { isOnline: true, locationId: '' })).status).toBe(400);
  });
});

describe('workshops', () => {
  beforeEach(() => addEvent('e1'));
  const add = (body: object = {}) => request('POST', '/api/events/e1/workshops', { as: 'olga', body: { ...WORKSHOP, ...body } });

  it('are saved with people and guests in their order', async () => {
    const { id, rev } = (await (await add({ mentors: [{ guestName: 'Gast' }, { personId: 'mia' }] })).json()) as {
      id: string;
      rev: string;
    };
    expect((await listPublic())[0]?.workshops[0]?.mentors).toEqual(['Gast', 'Mia']);
    const change = (as: string, mentors: object[]) => request('PUT', `/api/workshops/${id}`, { as, body: { ...WORKSHOP, rev, mentors } });
    expect((await change('olga', [{ personId: 'emil' }])).status).toBe(200);
    // The refused save must not touch the list of mentors either.
    expect((await change('emil', [{ personId: 'mia' }])).status).toBe(409);
    expect((await listPublic())[0]?.workshops[0]?.mentors).toEqual(['Emil']);
  });
  it('need a short code that is unique within the event', async () => {
    await add();
    expect((await errorOf(await add({ shortCode: 'SCRATCH' }))).fields).toHaveProperty('shortCode');
    expect((await add({ shortCode: 'mit leerzeichen' })).status).toBe(400);
  });
  it.each([
    { joinUrl: 'javascript:alert(1)' },
    { joinUrl: 'http://zoom.us/1' },
    { mode: 'in_person' },
    { mentors: [{ personId: 'mia' }, { personId: 'mia' }] },
    { mentors: [{ personId: 'unknown' }] },
  ])('refuse %j', async (body) => {
    expect((await add(body)).status).toBeGreaterThanOrEqual(400);
    expect(await count('workshops')).toBe(0);
  });
});

it('copies of a meeting of the mentors are not public either', async () => {
  await addEvent('e1', { mentorsOnly: true });
  await request('POST', '/api/events/e1/duplicate', { as: 'olga', body: { dates: ['2099-03-01'], publish: true } });
  expect(await count('events', 'mentors_only = 1')).toBe(2);
  expect(await listPublic()).toEqual([]);
});

it('copies are published without a place only for the mentors', async () => {
  await addEvent('open', { isOnline: false, status: 'draft' });
  await addEvent('team', { isOnline: false, mentorsOnly: true });
  await addEvent('other', { isOnline: false, otherLocation: 'Café' });
  const copy = async (id: string) =>
    (await request('POST', `/api/events/${id}/duplicate`, { as: 'olga', body: { dates: ['2099-03-01'], publish: true } })).status;
  expect([await copy('open'), await copy('team'), await copy('other')]).toEqual([400, 200, 200]);
  expect(await count('events', "event_date = '2099-03-01' AND other_location = 'Café'")).toBe(1);
});

it('duplicates an event with workshops and links, but without answers', async () => {
  await addEvent('e1', { status: 'cancelled', cancelReason: 'x', legacyId: 'old' });
  await addWorkshop('w1', 'e1', { joinUrl: 'https://example.org/j', cancelled: true });
  await env.DB.prepare("INSERT INTO workshop_mentors VALUES ('w1', 0, 'mia', NULL), ('w1', 1, NULL, 'Gast')").run();
  await env.DB.prepare("INSERT INTO registrations VALUES ('e1', 'mia', 'yes', NULL, '2026-01-01', 'mia')").run();
  const dates = Array.from({ length: 30 }, (_, i) => `2099-03-${String(i + 1).padStart(2, '0')}`);
  expect((await request('POST', '/api/events/e1/duplicate', { as: 'olga', body: { dates, publish: true } })).status).toBe(200);
  expect(await count('events', "status = 'published' AND cancel_reason IS NULL AND legacy_id IS NULL")).toBe(30);
  expect(await count('workshops', "cancelled = 0 AND join_url = 'https://example.org/j'")).toBe(30);
  expect(await count('workshop_mentors')).toBe(62);
  expect(await count('registrations')).toBe(1);
});

describe('answers', () => {
  it('can be changed until the event starts, in Vienna time', async () => {
    await addEvent('winter', { eventDate: '2027-01-08', startTime: '16:00', endTime: '18:00' });
    await addEvent('summer', { eventDate: '2027-07-09', startTime: '16:00', endTime: '18:00' });
    at('2027-01-08T14:59:00Z');
    expect((await answer('winter')).status).toBe(200);
    expect((await answer('winter', 'no')).status).toBe(200);
    expect(await env.DB.prepare('SELECT status FROM registrations').first('status')).toBe('no');
    at('2027-01-08T15:00:00Z');
    expect((await answer('winter')).status).toBe(409);
    at('2027-07-09T13:59:00Z');
    expect((await answer('summer')).status).toBe(200);
    at('2027-07-09T14:00:00Z');
    expect((await answer('summer')).status).toBe(409);
  });
  it('stay open all day without a time, and until the first running workshop of an online event', async () => {
    await addEvent('no-time', { eventDate: '2027-01-08' });
    await addEvent('online', { eventDate: '2027-01-08' });
    await addWorkshop('early', 'online', { startTime: '10:00', endTime: '11:00', cancelled: true });
    await addWorkshop('late', 'online', { startTime: '16:00', endTime: '17:00' });
    at('2027-01-08T14:59:00Z');
    expect((await answer('online')).status).toBe(200);
    at('2027-01-08T15:00:00Z');
    expect((await answer('online')).status).toBe(409);
    at('2027-01-08T22:59:00Z');
    expect((await answer('no-time')).status).toBe(200);
    at('2027-01-08T23:00:00Z');
    expect((await answer('no-time')).status).toBe(409);
  });
  it('organizers can correct them afterwards', async () => {
    await addEvent('old', { eventDate: '2026-01-09' });
    expect((await answer('old')).status).toBe(409);
    expect((await request('PUT', '/api/events/old/registrations/mia', { as: 'olga', body: { status: 'yes' } })).status).toBe(200);
    expect(await env.DB.prepare('SELECT updated_by FROM registrations').first('updated_by')).toBe('olga');
  });
  it('are not possible for drafts', async () => {
    await addEvent('draft', { status: 'draft' });
    expect((await answer('draft')).status).toBe(409);
  });
  it('show comments only to organizers and to the person who wrote them', async () => {
    await addEvent('e1');
    await answer('e1', 'yes', { comment: 'Komme später' });
    const seenBy = async (id: string, role: string) => (await listAnswers(['e1'], { id, role })).get('e1')?.[0]?.comment;
    expect(await seenBy('olga', 'organizer')).toBe('Komme später');
    expect(await seenBy('mia', 'mentor')).toBe('Komme später');
    expect(await seenBy('max', 'mentor')).toBeNull();
  });
});
