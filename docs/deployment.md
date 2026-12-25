# Deployment

One environment on Cloudflare, production, and no staging (Rainer, 2026-12-25): the club can live with a broken page until the next pull request. `.github/workflows/qa.yml` checks every pull request, checks `main` again after the merge, and then runs `npm run deploy` with the build that was tested. For people: [operations.md](operations.md).

## Rules

- **Tests never get access to Cloudflare.** Every test database is a simulation: `test/worker` in memory, e2e in `.cloudflare/e2e-<port>`. If a test seems to need the real database or a second environment, the simulation is missing something. Extend it instead.
- **Only the job `Production` sees the token.** The GitHub environment gives it to `main` only. Do not move the token to a repository secret, and do not use `pull_request_target`: the repository is public, and anybody can open a pull request.
- **Checks after a deployment only read.** `scripts/deploy.ts` looks at three pages.
- **One build for everything.** Local tests, GitHub and production use the same output. A difference between them must be a secret of the Worker, never a build mode or a variable in `cloudflare.config.ts`. Otherwise we deploy something that nobody tested.
- **Migrations run before the new code**, so for a moment the old code works with the new database. A rollback also brings the old code back, but not the old database. Only add; remove a column one release after the code stopped using it.

## Gotchas

- `cloudflare.config.ts` must not import a file that the Worker imports too. `npm run dev` then answers every Worker page with "Failed to load url". That is why `BEFORE_LAUNCH` exists twice.
- `.dev.vars.<mode>` replaces `.dev.vars` in that mode, and `npm run build` and `npm run preview` have the mode `production`. A file `.dev.vars.production` would therefore give the real secrets to the tests. Use another name for such a file (`.secrets.*` is ignored by Git).
- The id of the database is also the name of its local file. After changing `DATABASE_ID`, every local database starts empty.
- Two `astro dev` in one folder destroy each other's `node_modules/.vite`. Delete that folder and restart.
