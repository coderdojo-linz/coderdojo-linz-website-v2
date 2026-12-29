import { globSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { expect, it } from 'vitest';
import { importEvents, type LegacyEvent } from '../../scripts/lib/legacy-events.ts';
import { seed } from '../../scripts/lib/seed.ts';

const legacy = JSON.parse(readFileSync('scripts/beispieldaten/termine.json', 'utf8')) as LegacyEvent[];
let n = 0;
const context = { now: '2026-12-25T00:00:00.000Z', id: () => `id-${++n}` };

function database() {
  const db = new DatabaseSync(':memory:');
  for (const file of globSync('migrations/*.sql').sort()) db.exec(readFileSync(file, 'utf8'));
  return db;
}

it('imports the dates of the old system unchanged, and only once', () => {
  const db = database();
  db.exec(importEvents(legacy, context).join('\n'));
  db.exec(importEvents(legacy, context).join('\n'));
  const rows = db.prepare('SELECT event_date, start_time, location_id FROM events ORDER BY event_date').all() as { event_date: string }[];
  expect(rows).toHaveLength(legacy.length);
  expect(rows[0]).toEqual({ event_date: '2027-01-08', start_time: '16:00', location_id: 'grand-garage' });
  // Every regular date is a Friday. A wrong time zone would show here.
  expect(new Set(rows.map((r) => new Date(`${r.event_date}T00:00:00Z`).getUTCDay()))).toEqual(new Set([5]));
});
it('stops at anything it does not know', () => {
  const [event] = legacy;
  if (!event) throw new Error('no example data');
  expect(() => importEvents([{ ...event, location: 'Mond' }], context)).toThrow('unbekannter Ort');
  expect(() => importEvents([{ ...event, type: 'Playground' }], context)).toThrow('unbekannte Art');
  expect(() => importEvents([{ ...event, workshops: [{}] }], context)).toThrow('hat Workshops');
});
it('the example data for local work fits the database, on any day', () => {
  for (const today of ['2026-12-25', '2027-02-28', '2027-07-04']) database().exec(seed(legacy, today).join('\n'));
});
