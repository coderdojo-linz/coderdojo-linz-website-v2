import { bindings, defineConfig, triggers } from 'cf/config';

// Everything here ends up in the build. Values that differ between local and production are secrets, so that a
// tested build can be deployed unchanged. Local values are in .dev.vars, created by `npm run setup`.
export default defineConfig({
  worker: {
    name: 'coderdojo-linz',
    entrypoint: './src/worker.ts',
    compatibilityDate: '2026-12-01',
    triggers: [triggers.scheduled({ schedule: '0 3 * * *' })],
    env: {
      // Placeholder id for local work. The first deployment replaces it with the real database.
      DB: bindings.d1({ id: '5f0c6d1e-1d57-4b0e-9a55-3f2b6c1d8e90', name: 'coderdojo-linz', jurisdiction: 'eu' }),
      // Simulated locally. In production the address must first be confirmed at Cloudflare, see docs/betrieb.md.
      CONTACT_MAIL: bindings.sendEmail({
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
      MICROSOFT_CLIENT_ID: bindings.secret(),
      MICROSOFT_CLIENT_SECRET: bindings.secret(),
      GOOGLE_CLIENT_ID: bindings.secret(),
      GOOGLE_CLIENT_SECRET: bindings.secret(),
      GITHUB_CLIENT_ID: bindings.secret(),
      GITHUB_CLIENT_SECRET: bindings.secret(),
    },
  },
});
