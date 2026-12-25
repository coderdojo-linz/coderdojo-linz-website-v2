import { bindings, defineConfig, triggers } from 'cf/config';
import { DATABASE_ID } from './scripts/lib/production.ts';

// The same as in src/lib/site.ts, which explains it; a test compares them. Importing a file of the Worker here breaks `npm run dev`.
const BEFORE_LAUNCH: boolean = true;

// There is one environment on Cloudflare: production. Local work and the tests use the same names and ids, but simulate
// everything on the own machine. Everything here ends up in the build. Values that differ between local and production
// are secrets, so that a tested build can be deployed unchanged. Local values are in .dev.vars, created by `npm run setup`.
export default defineConfig({
  worker: {
    name: 'coderdojo-linz',
    entrypoint: './src/worker.ts',
    compatibilityDate: '2026-12-01',
    workersDev: BEFORE_LAUNCH, // afterwards it would be a second public copy of the website
    previewUrls: false,
    observability: { enabled: true },
    triggers: [triggers.scheduled({ schedule: '0 3 * * *' })],
    env: {
      DB: bindings.d1({ id: DATABASE_ID, name: 'coderdojo-linz', jurisdiction: 'eu' }),
      // The address must first be confirmed at Cloudflare, see docs/betrieb.md.
      CONTACT_MAIL:
        !BEFORE_LAUNCH &&
        bindings.sendEmail({
          destinationAddress: 'info@linz.coderdojo.net',
          allowedSenderAddresses: ['formular@web.linz.coderdojo.net'],
        }),
      // Spam protection of the contact form. Locally Cloudflare's public test keys.
      TURNSTILE_SITE_KEY: bindings.secret(),
      TURNSTILE_SECRET_KEY: bindings.secret(),
      SITE_URL: bindings.secret(),
      BETTER_AUTH_URL: bindings.secret(),
      BETTER_AUTH_SECRET: bindings.secret(),
      CLUB_TENANT_ID: bindings.secret(),
      MENTOR_GROUP_ID: bindings.secret(),
      ENTRA_CLIENT_ID: bindings.secret(),
      ENTRA_CLIENT_SECRET: bindings.secret(),
      GOOGLE_CLIENT_ID: bindings.secret(),
      GOOGLE_CLIENT_SECRET: bindings.secret(),
      GITHUB_CLIENT_ID: bindings.secret(),
      GITHUB_CLIENT_SECRET: bindings.secret(),
    },
  },
});
