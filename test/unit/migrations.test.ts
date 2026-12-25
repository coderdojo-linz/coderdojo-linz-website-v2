import { globSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// SQLite cannot change a rule of a table, so Drizzle drops and rebuilds it. In D1 this also deletes all rows that
// belong to it, for example every answer of every event. List a migration here only after reading and trying it.
const REVIEWED: string[] = [];

it('no migration drops a table or forgets STRICT', () => {
  for (const file of globSync('migrations/*.sql')) {
    const sql = readFileSync(file, 'utf8');
    if (!REVIEWED.includes(file)) expect(sql, file).not.toMatch(/DROP TABLE/i);
    expect(sql.match(/^CREATE TABLE/gm)?.length ?? 0, file).toBe(sql.match(/^\) STRICT;/gm)?.length ?? 0);
  }
});
