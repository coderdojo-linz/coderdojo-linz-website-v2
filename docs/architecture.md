# Architecture

## Two runtimes

- **Static pages are rendered in Node at build time, everything else in the Worker.** The Worker's settings and database do not exist in Node. So whatever a static page imports, directly or not, must not reach `src/lib/config.ts` at module level. The middleware runs for static pages too. Where both worlds meet, load the Worker part with `await import()` inside the function.
- `astro:content` works in static pages only. A Worker-rendered page that needs content must get it another way, or become static with a server island for the live part.
- A static page that needs live data uses a server island (`server:defer`). Its fallback must be useful on its own, because the page has to work when the database does not.
- If a build error names `cloudflare:workers`, look for a new import chain from a static page, not for a missing package.

## Two addresses

- Tutorials contain old demo scripts, some of which load code from other hosts. On a shared address each of them could act as a signed-in organizer. That is the only reason for the second address, and the reason not to give it up for convenience.
- **Cloudflare serves static files on every address of a Worker, before our code runs.** The middleware cannot hide them. In production, the routes of the mentor address will let through only the mentor pages, `/api` and `/_astro`. So the mentor area can use nothing from `public/`: import files as assets and link to the public site with its full address. Locally you do not notice a mistake here, because one address serves both.
- Locally, any port or host name works (`IS_LOCAL`), for example a phone in the same network. The tests in `test/worker` use two addresses, as in production. Test rules about addresses there.

## Headers and caching

- `public/_headers` applies to static files only, the middleware to Worker responses only. A header for everything belongs in both.
- There is deliberately no cache in front of the Worker. One forgotten header could store a signed-in page for others.
- Kids load pictures and scripts of our tutorials into online editors. The cross-origin header for `/uebungsanleitungen/` looks unused in this repository, but is needed.

## Cost

- Static files are free and unlimited; Worker requests and CPU time are not. Prefer static, and do not add a paid Cloudflare product as a side effect. The Astro adapter offers some by default (image service, key-value store for sessions), which are switched off in `astro.config.ts`. Check this after updating the adapter.
- Better Auth loads when the Worker starts, because loading it takes a noticeable part of the CPU time a request may use.

## Moving to another host

Only `src/lib/config.ts` imports `cloudflare:workers` (a lint rule keeps it that way). Keep other platform-specific code in as few files.
