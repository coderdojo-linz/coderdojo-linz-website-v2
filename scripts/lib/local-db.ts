import { execFileSync } from 'node:child_process';
import { globSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const DATABASE_ID = '5f0c6d1e-1d57-4b0e-9a55-3f2b6c1d8e90';

/** Opens the simulated database that `astro dev` uses. */
export function findLocalDb(state = '.cloudflare/state'): DatabaseSync {
  const files = globSync(`${state}/**/miniflare-D1DatabaseObject/*.sqlite`).filter((file) => !file.endsWith('metadata.sqlite'));
  if (files.length !== 1 || !files[0]) throw new Error(`Eine lokale Datenbank erwartet, ${files.length} gefunden (${state}).`);
  const db = new DatabaseSync(files[0]);
  db.exec('PRAGMA busy_timeout = 3000; PRAGMA foreign_keys = ON');
  return db;
}

/** Creates the database or brings it up to date, then opens it. */
export function openLocalDb(state?: string): DatabaseSync {
  const target = state ? ['--persist-to', state] : [];
  execFileSync('npx', ['cf', 'd1', 'migrations', 'apply', DATABASE_ID, '--local', '--quiet', ...target], {
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  return findLocalDb(state);
}
