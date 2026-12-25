import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

// Two addresses, as in production. No real provider is ever asked: the tests answer for them.
const bindings = {
  SITE_URL: 'https://linz.example.org',
  BETTER_AUTH_URL: 'https://intern.example.org',
  TURNSTILE_SITE_KEY: 'site-key',
  TURNSTILE_SECRET_KEY: 'secret-key',
  BETTER_AUTH_SECRET: 'only-for-tests-only-for-tests-only-for-tests',
  CLUB_TENANT_ID: '11111111-1111-4111-8111-111111111111',
  MENTOR_GROUP_ID: '22222222-2222-4222-8222-222222222222',
  ENTRA_CLIENT_ID: 'entra',
  ENTRA_CLIENT_SECRET: 'x',
  GOOGLE_CLIENT_ID: 'google',
  GOOGLE_CLIENT_SECRET: 'x',
  GITHUB_CLIENT_ID: 'github',
  GITHUB_CLIENT_SECRET: 'x',
};

export default defineConfig(async () => ({
  test: {
    projects: [
      {
        plugins: [
          cloudflareTest({
            config: true,
            main: './test/worker/empty.ts',
            miniflare: {
              bindings: { ...bindings, TEST_MIGRATIONS: await readD1Migrations('./migrations') },
              // Part of cloudflare.config.ts only after the launch, but the contact form is always tested.
              email: { send_email: [{ name: 'CONTACT_MAIL' }] },
            },
          }),
        ],
        test: { name: 'worker', include: ['test/worker/**/*.test.ts'], setupFiles: ['./test/worker/setup.ts'] },
      },
      { test: { name: 'node', include: ['test/unit/**/*.test.ts'] } },
    ],
  },
}));
