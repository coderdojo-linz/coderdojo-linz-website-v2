# Website of CoderDojo Linz

Public pages, tutorials, dates, and an area for mentors. Built with [Astro](https://astro.build/), runs on Cloudflare Workers with a D1 database.

- **Writing texts and tutorials:** [docs/inhalte-schreiben.md](docs/inhalte-schreiben.md) (German)
- **Sign-in setup, database, operations:** [docs/betrieb.md](docs/betrieb.md) (German)
- **Why it is built this way:** [specs/2026-12-25-tech-redesign.md](specs/2026-12-25-tech-redesign.md)

## Start

You need [Node 26](https://nodejs.org/) and Git. No accounts are necessary.

```
npm ci
npm run setup    # settings, local database, example data
npm run dev      # http://localhost:4321
```

The mentor area is at http://localhost:4321/mentoren-bereich. While developing, the sign-in page offers "Anmelden als …" with invented people: Olga and Emil organize, Mia and Max are mentors. This page is not part of the build.

To look at the website on a phone in the same network: `npm run dev -- --host`

To start over with fresh example data: stop the server, delete the folder `.cloudflare/state`, run `npm run setup`.

## Checks

| Command                           | What it does                                                                     |
| --------------------------------- | -------------------------------------------------------------------------------- |
| `npm run check:content`           | Missing pictures and links, picture sizes, GPS positions, with German messages   |
| `npm run typecheck`               | Types                                                                            |
| `npm run lint` / `npm run format` | Biome: check / fix                                                               |
| `npm test`                        | Server rules in the Workers runtime: sign-in, permissions, dates, invitations    |
| `npm run build`                   | Builds the website                                                               |
| `npm run check:build`             | All 2,635 addresses of the old website, redirects, no local sign-in in the build |
| `npm run e2e`                     | Browser tests of the finished build: desktop, 360 px phone, iPhone               |

The browser tests need the browsers once: `npx playwright install chromium webkit`. Two test runs at the same time need different ports: `E2E_PORT=4398 npm run e2e -- --project phone`.

## Where things are

| Folder         | Content                                                                                         |
| -------------- | ----------------------------------------------------------------------------------------------- |
| `src/content`  | All texts: `uebungen` (tutorials), `seiten` (other pages), `mentoren` (profiles)                |
| `src/pages`    | Addresses. `api` holds the endpoints, `mentoren-bereich` the mentor area                        |
| `src/lib`      | Rules and database access. `schema.ts` describes the database, `time.ts` everything about dates |
| `src/mentor`   | React components of the mentor area                                                             |
| `src/markdown` | The extra blocks for authors, such as `:::bild`                                                 |
| `migrations`   | Changes of the database, applied by `npm run setup`                                             |
| `scripts`      | Setup, checks, import of the old dates, and the one-time conversion of the old website          |
| `test`, `e2e`  | Tests                                                                                           |

Things worth knowing before changing code:

- **Dates and times are Vienna wall time as text.** Only `viennaClock` converts, and only "now".
- **Every endpoint uses `endpoint()` from `src/lib/api.ts`** and has a line in `test/worker/permissions.test.ts`. A test fails otherwise.
- **The mentor area allows no inline scripts.** Interactive parts are listed in `src/mentor/islands.ts` and placed with `<Insel>`.
- **Database changes:** edit `src/lib/schema.ts`, then `npx drizzle-kit generate`. Read the result: SQLite cannot change a rule of an existing table, so Drizzle rebuilds the table, and dropping `events` would delete all answers. New tables need `STRICT` added by hand.
