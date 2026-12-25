/// <reference types="@cloudflare/vitest-plugin/types" />
import { applyD1Migrations } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, vi } from 'vitest';
import { clearCookies } from './helpers';

await applyD1Migrations(env.DB, (env as unknown as { TEST_MIGRATIONS: Parameters<typeof applyD1Migrations>[1] }).TEST_MIGRATIONS);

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
  'verification',
  'rate_limit',
];

beforeEach(async () => {
  await env.DB.batch(TABLES.map((table) => env.DB.prepare(`DELETE FROM ${table}`)));
  clearCookies();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
