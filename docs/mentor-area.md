# Mentor area

## React without inline scripts

- The security policy allows only our own files: no inline scripts and no inline styles. This rules out Astro's `client:*` directives, because Astro starts them with an inline script. Our replacement is `<Insel>` together with `src/mentor/islands.ts`. Its data ends up in the HTML, so pass only what this person may see.
- **The policy is off in `npm run dev`**, because the development server needs inline scripts. Violations appear only in the build. The e2e tests open every mentor page and fail for each message in the console, so add new pages to their list.
- `style={{…}}` works in the browser, but not in HTML from the server. Use classes.
- Render the content on the server first where it matters. Answering is the most frequent task, usually on a phone with a bad connection. See `MentorEvent.astro`.
- `@astrojs/react` is not installed on purpose. It is not needed without `client:*`, and it logs false "Invalid hook call" errors when Astro tries to render our components.

## Forms

- Browser and server use the same Zod schemas from `src/lib/validation.ts`. Whatever `src/mentor` imports from `src/lib` ends up in the browser, so import only types from files that use the database.
- Messages of `ApiError` and Zod are shown to people as they are: German, friendly, and with a way out.
- Never lose typed text. After an error the form stays as it is.
- Build fields from `src/mentor/parts.tsx`. They connect label, hint and error for screen readers and have the right size for fingers.
- Date and time fields follow the language of the browser (`mm/dd/yyyy`, AM/PM), and a page cannot change that. `TextField` and `Dates` therefore repeat the value in German below. We keep the built-in fields, because they work well on phones.
- Things that cannot be undone need `Confirm`, with the consequence in words.
- After a change that other parts of the page show, reload or navigate. There is no shared state between two `<Insel>`. The two exceptions, where a reload would lose the place in the list, are the DOM event in `OpenAnswers.tsx` and the CSS in `MentorEvent.astro` that follows `aria-expanded` of `Answer.tsx`.

## Where writes live

Writes belong into `.ts` files in `src/lib`, never into `.astro` files. The linter does not find a forgotten `await` there.
