import { describe, expect, it } from 'vitest';
import { assignAnchors } from '../../src/lib/anchors';
import { cleanUp } from '../../src/lib/clean-up';
import { env } from '../../src/lib/config';
import { listPast, listPublic, listUpcoming, nextEvent } from '../../src/lib/events';
import { renderMarkdown } from '../../src/lib/markdown';
import { formatDistance, formatLong, formatShort, viennaClock } from '../../src/lib/time';
import { addEvent, addPerson, addWorkshop, count } from './helpers';

const at = (iso: string) => viennaClock(new Date(iso));

describe('dates', () => {
  it('an event stays in the list until midnight in Vienna, in winter and summer', async () => {
    await addEvent('winter', { eventDate: '2027-01-08' });
    await addEvent('summer', { eventDate: '2027-07-09' });
    expect(await listPublic(at('2027-01-08T22:59:59Z'))).toHaveLength(2);
    expect(await listPublic(at('2027-01-08T23:00:00Z'))).toHaveLength(1);
    expect(await listPublic(at('2027-07-09T21:59:59Z'))).toHaveLength(1);
    expect(await listPublic(at('2027-07-09T22:00:00Z'))).toHaveLength(0);
  });
  it('are written the Austrian way', () => {
    expect(formatLong('2027-01-08')).toBe('Freitag, 8. Jänner 2027');
    expect(formatShort('2027-01-08')).toBe('Fr 08.01.2027');
  });
  it('say how far away an event is, also across a clock change', () => {
    expect(formatDistance('2027-01-08', '2027-01-08')).toBe('heute');
    expect(formatDistance('2027-01-08', '2027-01-07')).toBe('morgen');
    expect(formatDistance('2027-04-02', '2027-03-26')).toBe('in 7 Tagen');
  });
  it('a clock change does not move anything', () => {
    expect(at('2027-03-28T00:59:00Z')).toEqual({ date: '2027-03-28', time: '01:59' });
    expect(at('2027-03-28T01:00:00Z')).toEqual({ date: '2027-03-28', time: '03:00' });
    expect(at('2027-10-31T00:59:00Z')).toEqual({ date: '2027-10-31', time: '02:59' });
    expect(at('2027-10-31T01:00:00Z')).toEqual({ date: '2027-10-31', time: '02:00' });
  });
});

it('the next event is one that is neither cancelled nor over', async () => {
  const times = { startTime: '16:00', endTime: '18:00' };
  await addEvent('cancelled', { eventDate: '2027-01-08', ...times, status: 'cancelled' });
  await addEvent('today', { eventDate: '2027-01-22', ...times });
  await addEvent('no-time', { eventDate: '2027-02-05' });
  const next = async (iso: string) => nextEvent(await listPublic(at(iso)), at(iso))?.id;
  expect(await next('2027-01-08T09:00:00Z')).toBe('today');
  expect(await next('2027-01-22T16:59:59Z')).toBe('today');
  expect(await next('2027-01-22T17:00:00Z')).toBe('no-time');
  expect(await next('2027-02-05T22:59:59Z')).toBe('no-time');
  expect(await next('2027-02-05T23:00:00Z')).toBeUndefined();
});

it('drafts and internal notes never appear in public', async () => {
  await addEvent('draft', { status: 'draft', title: 'GEHEIM' });
  await addEvent('e1', { internalNote: 'GEHEIM' });
  await addWorkshop('w1', 'e1', { joinUrl: 'https://example.org/GEHEIM' });
  const text = JSON.stringify(await listPublic());
  expect(text).toContain('w1');
  expect(text).not.toContain('GEHEIM');
  expect(await listUpcoming()).toHaveLength(2);
});

it('meetings of the mentors never appear in public, not even when they are cancelled', async () => {
  const row = { mentorsOnly: true, title: 'GEHEIM', eventDate: '2027-01-08' };
  await addEvent('meeting', row);
  await addEvent('cancelled', { ...row, status: 'cancelled', cancelReason: 'GEHEIM' });
  await addEvent('e1', { eventDate: '2027-01-22' });
  const events = await listPublic(at('2027-01-02T12:00:00Z'));
  expect(events.map((event) => event.id)).toEqual(['e1']);
  expect(nextEvent(events, at('2027-01-02T12:00:00Z'))?.id).toBe('e1');
  expect(await listUpcoming(at('2027-01-02T12:00:00Z'))).toHaveLength(3);
});

describe('join links', () => {
  // [day of the workshop, last moment without the link, first moment with the link]
  it.each([
    ['a normal day', '2027-01-08', '2027-01-07T14:59:59Z', '2027-01-07T15:00:00Z'],
    ['the day of the change to summer time', '2027-03-28', '2027-03-27T14:59:59Z', '2027-03-27T15:00:00Z'],
    ['the day after the change to summer time', '2027-03-29', '2027-03-28T13:59:59Z', '2027-03-28T14:00:00Z'],
    ['the day of the change to winter time', '2027-10-31', '2027-10-30T13:59:59Z', '2027-10-30T14:00:00Z'],
    ['the day after the change to winter time', '2027-11-01', '2027-10-31T14:59:59Z', '2027-10-31T15:00:00Z'],
  ])('appear one day before, at the same time: %s', async (_, eventDate, before, after) => {
    await addEvent('e1', { eventDate });
    await addWorkshop('w1', 'e1', { startTime: '16:00', joinUrl: 'https://example.org/j' });
    expect((await listPublic(at(before)))[0]?.workshops[0]).toMatchObject({ joinUrl: null, joinLater: true });
    expect((await listPublic(at(after)))[0]?.workshops[0]).toMatchObject({ joinUrl: 'https://example.org/j', joinLater: false });
  });
  it('disappear when the workshop or the event is cancelled', async () => {
    await addEvent('e1', { eventDate: '2027-01-08' });
    await addWorkshop('w1', 'e1', { cancelled: true, joinUrl: 'https://example.org/j' });
    await addEvent('e2', { eventDate: '2027-01-08', status: 'cancelled' });
    await addWorkshop('w2', 'e2', { joinUrl: 'https://example.org/j' });
    expect(JSON.stringify(await listPublic(at('2027-01-08T14:00:00Z')))).not.toContain('https://example.org/j');
  });
});

it('links to dates and workshops stay unique', () => {
  const event = (eventDate: string, ...codes: string[]) =>
    ({ eventDate, workshops: codes.map((shortCode) => ({ shortCode })) }) as Parameters<typeof assignAnchors>[0][number];
  expect(assignAnchors([event('2027-01-08', 'Scratch', 'events'), event('2027-01-08', 'Python'), event('2027-01-22', 'Scratch')])).toEqual([
    { id: '08.01.2027', workshops: ['Scratch', 'events-2027-01-08'] },
    { id: '08.01.2027-2', workshops: ['Python'] },
    { id: '22.01.2027', workshops: ['Scratch-2027-01-22'] },
  ]);
});

it.each([
  ['<script>alert(1)</script>', /<script/],
  ['<img src=x onerror=alert(1)>', /<img/],
  ['![x](https://foreign.example.org/x.png)', /<img/],
  ['[x](javascript:alert(1))', /<a/],
  ['[x](http://example.org)', /<a/],
  ['[x](data:text/html,x)', /<a/],
])('texts of events cannot contain %s', (text, forbidden) => {
  expect(renderMarkdown(text)).not.toMatch(forbidden);
});
it('texts of events can contain links and lists', () => {
  expect(renderMarkdown('- **Wichtig**\n- [Info](https://example.org)')).toMatch(
    /<li><strong>Wichtig.*<a href="https:\/\/example\.org" target="_blank" rel="noopener">/s,
  );
});

it('the daily clean-up deletes old answers, but no events', async () => {
  await addPerson('mia');
  await addEvent('old', { eventDate: '2026-01-07' });
  await addEvent('recent', { eventDate: '2026-01-08' });
  await env.DB.prepare(
    "INSERT INTO registrations VALUES ('old', 'mia', 'yes', NULL, '2026-01-01', 'mia'), ('recent', 'mia', 'yes', NULL, '2026-01-01', 'mia')",
  ).run();
  await env.DB.prepare("INSERT INTO rate_limit VALUES ('1', 'old', 1, 0), ('2', 'new', 1, 1799366400000)").run();
  await env.DB.prepare(
    "INSERT INTO invitations (id, token_hash, person_id, created_at, expires_at) VALUES ('i', 'h', 'mia', '2026-01-01', '2026-02-01')",
  ).run();
  await cleanUp(new Date('2027-01-08T03:00:00Z'));
  expect([await count('events'), await count('registrations'), await count('rate_limit'), await count('invitations')]).toEqual([
    2, 1, 1, 0,
  ]);
  expect(await listPast(at('2027-01-08T03:00:00Z'))).toHaveLength(1);
});
