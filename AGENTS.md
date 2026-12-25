# CoderDojo Linz website

Website of a free coding club for kids in Linz, Austria: tutorials and info pages, a list of dates, and a small sign-in area where mentors manage events and say whether they come. Most visitors use a phone. Running it must stay free or nearly free. Kids have no accounts.

## Commands

```
npm ci && npm run setup       # once: local settings, database, example data. No accounts needed
npm run dev                   # started by an agent it runs in the background: npx astro dev status | logs | stop
npm run lint                  # npm run format fixes most of it
npm run typecheck
npm test                      # one file: npx vitest run test/worker/events.test.ts
npm run check:content         # after changes in src/content or public
npm run build                 # always before the next two, they look at the finished build
npm run check:build
npm run e2e                   # one part: npm run e2e -- --project phone e2e/pages.spec.ts
```

Every change goes through a pull request. GitHub runs all of this there and again after the merge, then deploys to production. Before a commit, run lint, typecheck and test, and the rest for everything visitors or authors would notice.

## Architecture

- **Astro on one Cloudflare Worker.** Public pages are built as static files. `/termine`, the mentor area and `/api` are rendered by the Worker on request.
- **Two addresses, one Worker:** the public site and the mentor area are separate for security. Locally one address serves both.
- **Texts are Markdown in Git, events and people are in a D1 database.** Rules and database access are in `src/lib`; pages and endpoints stay thin.
- **React only in the mentor area** (`src/mentor`). Public pages work without JavaScript; only the contact form needs it.

## Your knowledge about the frameworks is probably outdated

Most libraries here had major releases recently, and code you remember may no longer work. Check the version in `package.json`, then read the current documentation before you use an API, change a configuration or explain an error.

| For                                                             | Source                                                                        |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Astro, its Cloudflare adapter                                   | MCP server `astro-docs` (`.mcp.json`, `.codex/config.toml`)                   |
| Better Auth                                                     | https://better-auth.com/llms.txt                                              |
| Cloudflare Workers, D1, `cf` command (replaces `wrangler` here) | `npx cf docs search "<question>"`, https://developers.cloudflare.com/llms.txt |
| Drizzle                                                         | https://orm.drizzle.team/llms.txt                                             |
| React                                                           | https://react.dev/llms.txt                                                    |
| Zod                                                             | https://zod.dev/llms.txt                                                      |
| Vitest                                                          | https://vitest.dev/llms.txt                                                   |
| Playwright                                                      | https://playwright.dev/docs/intro                                             |
| Tailwind CSS                                                    | https://tailwindcss.com/docs                                                  |
| Biome                                                           | https://biomejs.dev/linter/                                                   |
| Sätteri (Markdown)                                              | https://satteri.bruits.org/                                                   |

Never put names, addresses, ids or secrets of this project into a search.

## Technical documentation

Read the file for the area before you change it.

- [docs/architecture.md](docs/architecture.md): where code runs, the two addresses, caching, what must stay cheap
- [docs/database.md](docs/database.md): D1, migrations, saving without transactions
- [docs/events.md](docs/events.md): dates and times, rules for events, answers and join links
- [docs/sign-in.md](docs/sign-in.md): who gets in, Better Auth, personal data
- [docs/mentor-area.md](docs/mentor-area.md): React without inline scripts, forms
- [docs/content.md](docs/content.md): Markdown, old addresses, pictures
- [docs/design.md](docs/design.md): phones, language, privacy of visitors
- [docs/deployment.md](docs/deployment.md): from the pull request to production, what may use the real database
- [docs/testing.md](docs/testing.md): what to test where, local tools

For people: [operations](docs/operations.md), and in German for the authors [writing content](docs/inhalte-schreiben.md). Update them when you change what they describe. The [spec](specs/2026-12-25-tech-redesign.md) explains the original decisions. It is not kept up to date; code and docs win.

## Where knowledge belongs

You maintain this file and `docs`. In this order:

1. **Can a tool check it?** Make it a type, a lint rule, a test or a check script, not a sentence.
2. **Is it about one file?** Write a comment in that file.
3. **Can it be found by reading a handful of files?** Do not write it down.
4. **Is it a pattern, practice, principle or gotcha that spans files or cost you time?** Write it into the topic file in `docs`, in English, for other agents. Say why, not what the code does. A new topic gets a new file and a line above.
5. **Does every agent need it for every task?** Only then it belongs here. Keep this file brief.

Correct or delete what is no longer true in the same commit as the change that made it wrong.
