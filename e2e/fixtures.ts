import { createHmac, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { DatabaseSync } from 'node:sqlite';
import { parseEnv } from 'node:util';
import { test as base } from '@playwright/test';
import { STATE } from '../playwright.config.ts';
import { findLocalDb } from '../scripts/lib/local-db.ts';
import { seed } from '../scripts/lib/seed.ts';
import { viennaClock } from '../src/lib/time.ts';

const TABLES = [
  'registrations',
  'workshop_mentors',
  'workshops',
  'events',
  'locations',
  'invitations',
  'people',
  'session',
  'account',
  'user',
  'rate_limit',
];
const legacy = JSON.parse(readFileSync('scripts/beispieldaten/termine.json', 'utf8'));
const secret = parseEnv(readFileSync('.dev.vars', 'utf8'))['BETTER_AUTH_SECRET'] ?? '';

interface Fixtures {
  /** The local test database, filled with the example data before every test. */
  db: DatabaseSync;
  /** Signs in as one of the people in scripts/lib/seed.ts, by writing a session. The build has no test sign-in. */
  signIn: (id: string) => Promise<void>;
  /** Collects requests to other websites. */
  foreignHosts: string[];
}

export const test = base.extend<Fixtures>({
  db: [
    // biome-ignore lint/correctness/noEmptyPattern: Playwright needs the braces
    async ({}, use) => {
      const db = findLocalDb(STATE);
      db.exec(`BEGIN; ${TABLES.map((t) => `DELETE FROM ${t};`).join('')} ${seed(legacy, viennaClock().date).join('')} COMMIT`);
      await use(db);
      db.close();
    },
    { auto: true },
  ],
  signIn: async ({ db, context, baseURL }, use) => {
    await use(async (id) => {
      const [token, now] = [randomUUID(), Date.now()];
      db.prepare('INSERT INTO session (id, token, user_id, expires_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)').run(
        randomUUID(),
        token,
        id,
        now + 3_600_000,
        now,
        now,
      );
      const signature = createHmac('sha256', secret).update(token).digest('base64');
      await context.addCookies([
        {
          name: 'better-auth.session_token',
          value: encodeURIComponent(`${token}.${signature}`),
          url: baseURL ?? '',
          httpOnly: true,
          sameSite: 'Lax',
        },
      ]);
    });
  },
  foreignHosts: async ({ page, baseURL }, use) => {
    const hosts: string[] = [];
    page.on('request', (request) => {
      if (/^https?:/.test(request.url()) && !request.url().startsWith(baseURL ?? '')) hosts.push(request.url());
    });
    await use(hosts);
  },
});
export { expect } from '@playwright/test';
