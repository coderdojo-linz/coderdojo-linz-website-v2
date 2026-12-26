# Testing and local tools

## What to test where

| Test                 | For                                                                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `test/worker`        | Rules, permissions and sign-in. Runs in the real Workers runtime with a database, but without Astro's pages. The default for new logic |
| `test/unit`          | Scripts, migrations and rules about the repository itself                                                                              |
| `e2e`                | What needs a browser or the build: security policy, layout on phones, whole tasks                                                      |
| `scripts/check-*.ts` | Content and the finished build                                                                                                         |

- Test a rule at the lowest level that shows it. The e2e tests are slow, because they share one database and run one after the other.
- Test through the endpoint (`request` in `test/worker/helpers.ts`), not by calling functions. Otherwise nobody notices a missing check.
- Set the clock with fake timers or the `now` parameter. Never use dates that will be in the past one day; the tests use the year 2099.
- Locale and time zone of the test browser are deliberately different from Vienna.

## e2e tests

- They test the last build. **After a change, run `npm run build` first**, otherwise you test the old code without noticing.
- They need `.dev.vars` (`npm run setup`) and the browsers.
- Each port has its own database. Run the three projects at the same time with different ports (see `playwright.config.ts`), but start them a few seconds apart. Otherwise their servers can fight over a debugging port (`EADDRINUSE`).
- The contact form tests need the internet: they use the real Turnstile with Cloudflare's test keys. `test/worker` answers for Cloudflare instead.
- The site has no test sign-in, also not in `npm run dev`. Do not add one: the server is often open to the whole network. The `signIn` fixture writes a session into the test database instead.

## The servers

- Astro recognizes agents and puts `astro dev` and `astro preview` into the background. The command returns at once, and the server keeps running after your task. Stop it with `npx astro dev stop`. `--ignore-lock` keeps a server in the foreground and allows a second one.
- Stop the server before you delete `.cloudflare/state`. Otherwise it fails with `SQLITE_CANTOPEN` until it is restarted.
- To look at the mentor area without a real account, write a temporary e2e test with the `signIn` fixture and take screenshots. The people are invented and defined in `scripts/lib/seed.ts`.
- Some things differ between `npm run dev` and the build: the security policy, redirects and headers exist only in the build (`npm run preview`).

## Dependencies

- Versions are exact. Update related packages together (Astro with its adapter, Sätteri with `@astrojs/markdown-satteri`, which decides the version, Vitest with the Cloudflare plugin, Playwright with axe). Two versions of `playwright-core` show up as confusing type errors in `e2e`.
- After an update of Astro or its adapter, run everything including `check:build` and e2e. Most of the gotchas in these documents were found by them.
