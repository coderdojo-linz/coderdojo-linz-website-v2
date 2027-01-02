import { globSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { expect, it } from 'vitest';
import { insert, seed } from '../../scripts/lib/seed.ts';

// SQLite cannot change a rule of a table, so Drizzle drops and rebuilds it. In D1 this also deletes all rows that
// belong to it, for example every answer of every event. List a migration here only after reading it, and try it below.
const REVIEWED = ['migrations/0002_other_location.sql'];

const files = globSync('migrations/*.sql').sort();
const read = (file: string) => readFileSync(file, 'utf8');

it('no migration drops a table or forgets STRICT', () => {
  for (const file of files) {
    const sql = read(file);
    if (!REVIEWED.includes(file)) expect(sql, file).not.toMatch(/DROP TABLE/i);
    // "CREATE TABLE … AS" makes the temporary copies of a reviewed migration.
    expect(sql.match(/^CREATE TABLE \S+ \(/gm)?.length ?? 0, file).toBe(sql.match(/^\) STRICT;/gm)?.length ?? 0);
  }
});

it('rebuilding the events keeps all data, also answers, workshops and the rules', () => {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  const at = files.indexOf('migrations/0002_other_location.sql');
  for (const file of files.slice(0, at)) db.exec(read(file));
  const stamp = { rev: 'r', created_at: 'x', updated_at: 'x' };
  // The example data is written for the newest database. Here it must fit the old one.
  for (const sql of seed(JSON.parse(readFileSync('scripts/beispieldaten/termine.json', 'utf8')), '2099-01-02'))
    if (!sql.includes('other_location')) db.exec(sql);
  db.exec(insert('events', { id: 'full', event_date: '2099-01-09', start_time: '16:00', end_time: '18:00', title: 'Alles', location_id: 'wissensturm', status: 'cancelled', mentors_only: 1, signup: 'external', signup_url: 'https://example.org', public_note: 'a', cancel_reason: 'b', internal_note: 'c', legacy_id: 'd', updated_by: 'demo-olga', ...stamp })); // biome-ignore format: one row
  db.exec(
    insert('registrations', { event_id: 'full', person_id: 'demo-mia', status: 'no', comment: 'x', updated_at: 'x', updated_by: null }),
  );
  const tables = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all() as { name: string }[]).map(
    (t) => t.name,
  );
  const dump = () => Object.fromEntries(tables.map((t) => [t, db.prepare(`SELECT * FROM ${t} ORDER BY 1, 2`).all()]));
  const before = dump();
  for (const table of ['events', 'registrations', 'workshops', 'workshop_mentors']) expect(before[table]?.length, table).toBeGreaterThan(1);

  db.exec(read('migrations/0002_other_location.sql'));
  const after = dump();
  expect(after).toEqual({ ...before, events: before['events']?.map((event) => ({ ...event, other_location: null })) });
  expect(db.prepare('PRAGMA foreign_key_check').all()).toEqual([]);
  // Nothing is left over, and deleting an event still takes its answers and workshops along.
  expect(db.prepare("SELECT name FROM sqlite_master WHERE name LIKE '%saved%' OR name LIKE '%new%' OR sql LIKE '%__new%'").all()).toEqual(
    [],
  );
  db.exec("DELETE FROM events WHERE id IN ('full', 'demo-online')");
  for (const table of ['registrations', 'workshops', 'workshop_mentors'])
    expect(db.prepare(`SELECT count(*) AS n FROM ${table}`).get(), table).toEqual({ n: 0 });
});
