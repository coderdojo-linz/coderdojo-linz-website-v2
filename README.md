# Website of CoderDojo Linz

Public pages, tutorials, dates, and an area for mentors. Built with [Astro](https://astro.build/), runs on Cloudflare Workers with a D1 database.

- **Writing texts and tutorials:** [docs/inhalte-schreiben.md](docs/inhalte-schreiben.md) (German)
- **Sign-in setup, database, operations:** [docs/operations.md](docs/operations.md)
- **Why it is built this way:** [specs/2026-12-25-tech-redesign.md](specs/2026-12-25-tech-redesign.md)

## Start

You need [Node 26](https://nodejs.org/) and Git. The public pages and all tests work without any account.

```
npm ci
npm run setup    # settings, local database, example data
npm run dev      # http://localhost:4321
```

The mentor area is at http://localhost:4321/mentoren-bereich. It needs a real sign-in, also while developing: [docs/operations.md](docs/operations.md) explains the setup and how the first person becomes an organizer. The people in the example data are invented, nobody can sign in as them.

To look at the website on a phone in the same network: `npm run dev -- --host`. This shows the public pages only, because the sign-in works only at `localhost`.

To start over with fresh example data: stop the server, delete the folder `.cloudflare/state`, run `npm run setup`.

## Checks

Every change goes through a pull request. GitHub runs all checks there, runs them again after the merge, and then puts the website into production.

| Command                           | What it does                                                                   |
| --------------------------------- | ------------------------------------------------------------------------------ |
| `npm run check:content`           | Missing pictures and links, picture sizes, GPS positions, with German messages |
| `npm run typecheck`               | Types                                                                          |
| `npm run lint` / `npm run format` | Biome: check / fix                                                             |
| `npm test`                        | Server rules in the Workers runtime: sign-in, permissions, dates, invitations  |
| `npm run build`                   | Builds the website                                                             |
| `npm run check:build`             | All 2,635 addresses of the old website, redirects, positions in pictures       |
| `npm run e2e`                     | Browser tests of the finished build: desktop, 360 px phone, iPhone             |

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

Before changing code, read [AGENTS.md](AGENTS.md). It is written for AI agents, but it is a good start for people too: it lists the technical documentation in `docs`, one file per topic. Claude Code and Codex find the Astro documentation server in `.mcp.json` and `.codex/config.toml` and ask once whether they may use it.
