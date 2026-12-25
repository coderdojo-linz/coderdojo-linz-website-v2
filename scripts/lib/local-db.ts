import { execFileSync } from 'node:child_process';
import { globSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const DATABASE_ID = '5f0c6d1e-1d57-4b0e-9a55-3f2b6c1d8e90';

/** Creates or updates the simulated database and opens it. */
export function openLocalDb(state = '.cloudflare/state'): DatabaseSync {
  execFileSync('npx', ['cf', 'd1', 'migrations', 'apply', DATABASE_ID, '--local', '--persist-to', state, '--quiet'], {
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  const files = globSync(`${state}/**/miniflare-D1DatabaseObject/*.sqlite`).filter((file) => !file.endsWith('metadata.sqlite'));
  if (files.length !== 1 || !files[0]) throw new Error(`Eine lokale Datenbank erwartet, ${files.length} gefunden (${state}).`);
  const db = new DatabaseSync(files[0]);
  db.exec('PRAGMA busy_timeout = 3000; PRAGMA foreign_keys = ON');
  return db;
}
