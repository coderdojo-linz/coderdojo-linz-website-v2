# Content

**Until the new website replaces the old one, `scripts/migrate-content.ts` may run again and overwrite `src/content`,** because mentors still write in the old repository. A correction made only by hand would be lost, so also add it to `FIXES` in that script. Delete this paragraph and the script after the switch.

## Principles

- **Authors are volunteers, and some know only GitHub's editor.** Whatever they can get wrong is explained in German, with file, line and a suggestion, by `scripts/check-content.ts` or by the Zod messages in `src/content.config.ts`. A new block or field needs three things: the code, a check there, and a paragraph in [inhalte-schreiben.md](inhalte-schreiben.md).
- Tutorials are linked from old chats and other websites. **No address ever disappears.** When you move or rename a page, add its old address to `aliases`. `npm run check:build` compares the build with all addresses of the old website. Removing one on purpose needs a line with a reason in `test/urls/legacy-removed.txt`.
- Files next to a text are published under the same address, including demos and downloads. That is why they are not in `public/`.

## Markdown

- The processor is Sätteri, not remark/rehype. Plugins for those do not work. To change a tree, return a new node or use the context object; assigning to a node has no effect.
- Blocks return finished HTML or add attributes to the tree. HTML from attributes must be escaped by hand.
- Astro removes spaces at line breaks between text and tags by default. We switched to the older behavior. The price: in `.astro` files, a line break before a comma or period becomes a visible space.
- Texts from the database (events, workshops) use a different and much stricter renderer, `src/lib/markdown.ts`. Organizers are trusted, but no text may load a picture from another host.

## Markdown addresses and llms.txt

- Every page made from a text is also published as that text: `/a/b.md` and `/a/b/.md` lead to `/a/b/index.md`. It is a redirect and not the text itself, so that relative links and pictures keep working. The file must stay identical to the source, so do not convert anything there.
- `llms.txt` and one file per topic (`src/lib/llms.ts`) are built from the titles and descriptions of the texts. To change what they say about a tutorial, change its `description`. Their links have no host: until the launch, `site` in `astro.config.ts` is still the old website.
- Pages whose text is in the code (home, Impressum, Datenschutz, Mentoren) have no Markdown address.

## Redirects

Cloudflare counts every rule after the first one with `*` as dynamic, allows 100 of them and ignores the rest without a message. `integrations/content-files.ts` sorts the rules, so add yours to `public/_redirects` or to `aliases` and do not write the final file yourself. Of the other rules, 2000 are allowed, and every page with a text needs two for its Markdown address. A rule applies even if the file exists, so a rule with `*` that leads to an address of the same form never ends.

## Pictures

- Published photos contain no GPS position; a check refuses them. Phone photos usually have one. Use `scripts/add-photos.ts` instead of copying.
- The film scans (`7618_*`, `7743_*`) keep their grain and colors: crop and scale only.
- The Dynatrace logo in photos is welcome, because they are a long-term sponsor. Do not crop it out.
- Every photo needs the consent of the people in it. Ask before you publish new ones.

## Limits of Cloudflare's static files

- One file above 25 MiB stops the whole deployment.
- Parts of a file cannot be requested, which Safari needs for videos. Put videos on a video platform.
- File types that Cloudflare does not know get no content type. Add a rule in `public/_headers`, as for Scratch and Python files. Text files need one too: production leaves out `charset=utf-8`, which the local server adds, so no test notices broken umlauts.
