# Design, language, privacy

## Phones first

- Design for 360 px and extend from there. Many kids and mentors use the website on nothing else.
- The page never scrolls sideways. Wide things (code, tables) scroll inside their own box.
- The most frequent action comes first: on the mentors' start page, the next event and its three answers are visible without scrolling, on `/termine` the next event with its calendar file.
- Lists become cards, not wide tables. Nothing depends on hovering.
- The e2e tests check width, target size (44 px), font size of inputs (16 px, otherwise iPhones zoom in) and contrast. If one fails, fix the page and not the limit.

## Look

- The website keeps the look of the old one. Improve details, do not redesign.
- The original blue has too little contrast for text. Text on or in blue uses `brand-strong`; the same goes for the other darkened tones in `src/styles/global.css`.
- Global rules for headings center them and draw a line below. Inside cards and dialogs this must be switched off, see existing cards.
- Large photos fill the width and a share of the window height, as on the old website. The user tried letterboxed and side-by-side photos and rejected them. Wide screens then show less than half of the photo, so choose photos with all heads in one band, set the position of each one, and look at the result at 390 and 1920 px.

## Language

- Everything visible is Austrian German ("Jänner"), short, and says "du". Prefer "Mentorinnen und Mentoren" over special characters.
- Code, comments and documentation are English. Only the guide for authors (`inhalte-schreiben.md`, `vorlage`) and the names of blocks for authors are German, because volunteers write the tutorials in German.

## Privacy of visitors

- **A page loads nothing from another host and sets no cookie**, so the website needs no cookie banner. Fonts and icons are our own files. Videos and demos start after a click (`::einbettung`), Cloudflare Turnstile when somebody selects a field of the contact form. This also rules out analytics, embedded maps and script CDNs.
- The only cookie is the session of the mentor area.
- Logs contain no names, addresses or request bodies. Use `logError`.
- Personal data needs an end: extend `src/lib/clean-up.ts` when you store something new about people, and tell the user that the privacy page has to mention it.
