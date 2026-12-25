# Technical redesign of linz.coderdojo.net

Status: the basis for the first version, 2026-12-25. That version is built and runs locally; deployment and cutover (sections 10 and 11) are still a plan. This document is not updated any more. Where it differs from the code or from `docs`, those are right.

Claims are marked where it matters: **[tested]** ran in a local throwaway project, **[docs]** comes from official documentation only, **[assumption]** is not verified. Everything else was measured in the old repository or on the live site.

## 1. Summary

The new site is **one Astro 7 project on one Cloudflare Worker**.

- The tutorials and info pages stay Markdown files in Git and are built into static pages.
- Events live in a small database (Cloudflare D1). The public dates page and the mentor area read from it.
- The mentor area has its own address, `linz-intern.coderdojo.net` (name can still change). Mentors sign in there with Better Auth: members of an Entra security group directly, everybody else through a personal invitation link.
- The site keeps its look and all its URLs.
- GitHub Actions checks, builds and deploys.

**Cost**

| Item | Per year | Needed? |
|---|---|---|
| Static pages, database, email to the club, GitHub Actions | $0 | yes |
| Paid Workers plan | $60 | perhaps |

The paid plan depends on one measurement: signing in used about 12.6 ms of CPU time locally, and the free plan allows 10 ms per request. Milestone 1 measures it on Cloudflare. The free limits count for the whole Cloudflare account; no other Worker runs there today.

**What you need to decide** is in section 3. One question needs an answer before launch; the others have a default.

## 2. Goals and limits

**Goals**

1. Replace Hugo, jQuery, Bootstrap 4, Azure Pipelines, the Azure Function, MongoDB and the Logic Apps.
2. Let organizers maintain events in the browser.
3. Let mentors say in advance whether they are coming.
4. Keep content easy to edit for volunteers on github.com.
5. Give the club a base that can be extended.
6. Work well on phones, for kids as well as for mentors. Many of both use the site that way.

**Not in version 1:** login for kids, check-in on the day, Zoom, Discord or email automation, a visual overhaul, full-text search, an English version, mentors editing their own workshops, an iCal feed, the link shortener.

**Second stage, wanted by Rainer:** the club's link shortener `meet.coderdojo.net` becomes part of the new website (section 11).

**Decided by Rainer:** Astro with React on Cloudflare Workers and D1, in the existing Cloudflare account that holds the DNS of `coderdojo.net`; a payment method and $5 per month if the free CPU limit is too low; members of an Entra group plus invited people with their own Microsoft, Google or GitHub account; roles organizer and mentor; online or in-person workshops with links pasted by hand; registration in advance only; import of upcoming events only; the mentor area on its own address; join links public from 24 hours before a workshop; answers stay unchanged when an event is moved; GPS positions are removed from pictures on the new site only, the old site stays as it is.

**Proposed in this spec:** everything else, in particular Better Auth, Drizzle, Tailwind, Biome and Vitest.

## 3. Open questions

**This needs an answer**

| # | Question | Needed for |
|---|---|---|
| 1 | Who checks the Impressum and the privacy page? What is the club's ZVR number? Launch waits for this. | Milestone 5 |

**These have a default that applies if you do not object**

| # | Question | Default | Needed for |
|---|---|---|---|
| 2 | May the three.js models (253 MB, linked nowhere) be left out? | Yes | Milestone 2 |
| 3 | Must unlinked files and original images keep their URLs? | Yes, except the models | Milestone 2 |
| 4 | Which outdated content should go? Candidates are in appendix C. | Keep everything; only fix the dates page | Milestone 2 |
| 5 | Do content changes need a review, and by whom? | One review, by one of two named people | Milestone 2 |
| 6 | May mentors see each other's answers? | Yes. Comments are for organizers only | Milestone 3 |
| 7 | How long do we keep mentors' answers? | 12 months after the event | Milestone 3 |
| 8 | Is the newsletter still sent, and is its HTML still taken from the old planner? | Link to the Mailchimp form; no HTML export | Milestone 3 |
| 9 | How long does a mentor stay signed in? | 30 days (section 7 explains the trade-off) | Milestone 4 |
| 10 | Keep the contact form, or replace it by a mail link? Which address receives the messages? The form needs mail records on a subdomain of its own (section 10), the link needs nothing. | Keep it; `info@linz.coderdojo.net` | Milestone 5 |

## 4. Architecture

```
linz.coderdojo.net ─────────┐
  static files: tutorials, info pages, images, demos (no Worker call)
  /termine, next-events part of the home page, /api/contact
                            ├── one Worker (Astro) ── D1 database (EU)
linz-intern.coderdojo.net ──┘
  /anmelden, /einladung, /mentoren-bereich/*
  /api/*        our endpoints
  /api/auth/*   Better Auth
```

| Cloudflare term | Closest thing in Azure |
|---|---|
| Worker | Azure Function that starts in milliseconds and also serves the static files |
| D1 | A small serverless SQL database. The engine is SQLite |
| Binding, secret | App setting, or a connection without a connection string |
| Route | Rule that sends requests for an address to a Worker |
| `workers.dev` address | `azurewebsites.net` address |

| Topic | Choice | Reason |
|---|---|---|
| Framework | Astro 7, React 19 only where needed | About 270 of 299 Markdown files are tutorials; they need no JavaScript |
| Hosting | One Worker with static assets | One deployment for both addresses. Static files are [free and unlimited](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) |
| Command line | `cf` with `cloudflare.config.ts` | The Astro adapter 15 no longer reads `wrangler.jsonc` [tested] |
| Database | D1 with EU jurisdiction, Drizzle | The jurisdiction can [only be set at creation](https://developers.cloudflare.com/d1/configuration/data-location/). Drizzle writes plain SQL migrations [tested] |
| API | Astro endpoints with Zod | No second router needed |
| Styling | Tailwind 4 with our own tokens | Keeps today's look (section 8) |
| Images | `imageService: 'compile'` | The adapter would otherwise use the Cloudflare Images service |

**Rules**

- Writes live in `.ts` files under `src/lib`, never in `.astro` files. Our linter does not find a forgotten `await` there.
- `cloudflare:workers` is imported only in a few files under `src/lib`. This keeps a later move to another host manageable.
- Astro sessions are switched off (`session: false`), because the adapter would otherwise add a key-value store we do not use.
- Better Auth is loaded when the Worker starts, not on the first request. That moved 30 to 60 ms out of the first sign-in request [tested]. This and the daily clean-up job need our own Worker entry file [tested]:

```ts
// src/worker.ts, set as `entrypoint` in cloudflare.config.ts, plus triggers.scheduled({ schedule: "0 3 * * *" })
import "./lib/auth";                                              // loads Better Auth at startup
import astro from "@astrojs/cloudflare/entrypoints/server";
import { cleanUp } from "./lib/clean-up";
export default { fetch: astro.fetch, scheduled: () => cleanUp() };
```

**Why the mentor area has its own address**

- Tutorial demos are old scripts, and some load libraries from other hosts, one without a fixed version. On a shared address, any of them could act as the signed-in organizer.
- On its own address, the session cookie never reaches the tutorials' address. A script there cannot read mentor pages, and its write requests fail the `Origin` check (section 7).
- **Static files are served on every address of a Worker, before our code runs.** So the mentor address gets Worker routes only for `/mentoren-bereich*`, `/anmelden*`, `/einladung*`, `/api/*` and `/_astro/*`. Its DNS record is proxied and has no server behind it, so tutorials and demos do not exist there. The smoke test checks this after every deployment, because it cannot be tested locally.
- The sign-in, invitation and mentor pages are all rendered by the Worker, never prebuilt as static files. On every other address, the middleware redirects them to the mentor address and answers 404 for `/api/*`, except `/api/contact`. Locally, both parts run on `localhost`.

**Response headers**

The `_headers` file covers static files only. The middleware must set headers on everything the Worker renders ([docs](https://developers.cloudflare.com/workers/static-assets/headers/)).

| Header | Where |
|---|---|
| `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` | Everywhere |
| `Access-Control-Allow-Origin: *` | Static files under `/uebungsanleitungen/` only (section 5 explains why). Never on `/api` or mentor pages |
| Content Security Policy with own scripts only and `frame-ancestors 'none'` | Sign-in, invitation and mentor pages. Tutorials and demos get none, because they embed foreign players and old scripts |
| `X-Robots-Tag: noindex` | Mentor pages, and everything on `workers.dev` and `linz-neu.coderdojo.net` |
| `Strict-Transport-Security`, without `includeSubDomains` | Everywhere, but only from milestone 6 on. Earlier it could block the way back to GitHub Pages |

**Public event pages**

- `/termine` is rendered on every request from a handful of rows. It works without JavaScript.
- The home page is static. Only its "next dates" part is loaded from the Worker (Astro server island), with a link to `/termine` as fallback [tested].
- **No server cache in version 1.** The traffic does not need one, and a cache in front of the Worker could store signed-in pages if one header were forgotten. If traffic grows, Workers Cache can be added for `/termine` alone.
- If the database fails, `/termine` answers 503 with a short text and the contact address. All static pages keep working.

## 5. Content and URLs

All 275 pages were converted and built with Astro 7.5.3 in a trial. On all 215 tutorial pages compared, the text matched the live site, apart from how code is split into tokens on 6 pages. The visual layout was not compared.

### Format

**Plain Markdown plus one block, `:::bild`.** 387 of the 897 image shortcodes become ordinary Markdown images. The other 510, which put text next to an image, become:

```markdown
1. :::bild{breite=7}
   ![Figur löschen](img/02-delete-scratchy.png)

   Als nächstes lösche die Figur Scratchy mit dem Namen *Sprite 1* …
   :::
```

GitHub's preview shows text and image correctly. MDX was rejected: 21 of the 275 pages do not parse as MDX, and authors would see JSX errors.

Astro 7 uses the Markdown processor Sätteri instead of remark. Our plugin is written for it. It must turn inline matches such as "micro:bit" back into text, otherwise the ending disappears [tested].

### Structure

```
src/content/uebungen/programmieren/scratch/fang-mich/
  index.md   img/…   fang-mich.sb3
src/content/mentoren/   src/content/seiten/
public/                 today's static/ folder, unchanged
```

- The folder path is the URL. Folders are renamed once to the form Hugo publishes today.
- A small integration copies downloads and original images next to their page, so their URLs stay the same [tested].
- Front matter is checked strictly (fields in appendix C). Unknown fields are errors, which catches typing mistakes such as today's `aliasis`.
- One bug is fixed on the way: every shortcode image on the live site has the alt text "(.Get 1)". 751 of them have a real text in the source.

### URL compatibility

The published branch contains 2,635 paths. They are committed as a list, and CI requests each of them after every build. Each must answer with the page or at most two redirects. Intended removals go into a second list with a reason.

| Case | Solution |
|---|---|
| Old aliases such as `/sponsoring.html` | `_redirects`, about 300 rules (limit 2,000) |
| Aliases without `.html`, which work today | A second rule per alias, otherwise 404 |
| `.sb3`, `.sprite3`, `.py` and similar | `_headers` rules, because Workers sends no content type [tested] |
| `/termine/index.html`, which fails when the Worker renders `/termine` [tested] | One redirect |
| RSS feeds and category pages | Redirect to the matching list page |
| Deep links `/termine/#Elektronikbasteln` and `/termine/#08.01.2027` | The page renders the same ids |
| Files used from other websites. The Space Shooter tutorial tells kids to load its images and a script from our address into the p5.js editor. GitHub Pages allows that for every file, Workers does not [tested] | `_headers` rule with `Access-Control-Allow-Origin: *`. The URL check also tests this header, because the page itself would look fine |

### Limits

- **25 MiB per file.** One larger file stops the whole deployment [tested]. `lab-Heft_Stationenlernen.pdf` shrinks to 18.6 MiB without visible loss. `totoro.glb` belongs to the unlinked models (question 2).
- **20,000 files.** The full output has about 3,300.
- **No partial downloads.** Static files ignore `Range` requests, which Safari may need for [video](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/). There are no videos in the repository today, only small sounds. New videos belong on a video platform.
- **Unknown addresses reach the Worker** and count towards the 100,000 requests per day of the free plan. If scanners use them up, `/termine` and the mentor area fail until midnight UTC, while static pages keep working.
- **Build time:** 22 s on 2 cores for conversion and images, without the real templates [tested].

### Repository

Start a new repository without the old history and archive the old one. Do not delete or rename it, because three tutorials link to files in it. The new one is public as well, so GitHub Actions stay free. It is still about 500 MB, or 55 MB less without the models, since the size is content and not history.

## 6. Events and mentor area

### How it works today

- In-person dates are typed into MongoDB by hand. The live API holds 11 upcoming events, all in person, without times and without workshops.
- Online workshops come from YAML files in `coderdojo-online`. A push starts an Azure Function that also creates Zoom meetings and Discord posts.
- `static/js/main.js` guesses start times from the location text and hard-codes exceptions by date. 42 commits since 2020 changed such details in code. One mistake hid the times of in-person events for two months in 2026.
- The number of workshops fell from 227 in 2021 to 19 in 2026. Since 2025, 42 of 67 were the same recurring workshop. **Copying matters more than a rich editor.**

### Model

Seven tables, full SQL in appendix A.

| Table | Purpose |
|---|---|
| `events` | Date, times, location, status, sign-up information |
| `workshops`, `workshop_mentors` | Workshops of an event and who runs them |
| `locations` | Address and default times that prefill the form |
| `people` | Name, role, active flag, optional link to a login |
| `invitations` | Single-use links for private accounts |
| `registrations` | One answer per person and event |

- **No event types.** An event has a location or is marked as online. "Playground", "Classroom" and "Advent of Code" no longer occur in the data.
- **Times are Vienna wall time, stored as text.** Without conversion there are no daylight saving errors. "Upcoming" is computed in the Worker for `Europe/Vienna`, never with SQLite's `date('now')`.
- **Online events may leave their time empty.** The time then runs from the first to the last workshop that is not cancelled. The public page and the closing time of answers use the same function.
- **Event status:** draft, published or cancelled. Cancelled events stay visible with a badge and a public reason, and can be published again. The reason has its own column, so cancelling does not overwrite the public note; publishing again clears it. Only drafts can be deleted.
- **Workshops have no draft status.** They appear with their event and can be cancelled one by one.
- **Join links of online workshops are public from 24 hours before the workshop,** because the kids have no login. Until then the page says when the link will appear, and the link is not in the HTML. "24 hours before" means the same Vienna clock time on the previous day. A cancelled workshop shows no link. Mentors always see it. The form recommends a waiting room.
- **Several events per day** are allowed. Today a YAML file would overwrite another event on the same date.

### Permissions

| Action | Public | Mentor | Organizer |
|---|---|---|---|
| See published and cancelled events | yes | yes | yes |
| See drafts, internal notes | no | yes | yes |
| See join links | from 24 hours before | yes | yes |
| Answer for oneself, see others' answers | no | yes | yes |
| See comments | no | own | all |
| Answer for somebody else | no | no | yes |
| Edit events, workshops, locations, people, invitations | no | no | yes |

The last active organizer **with a login** cannot be demoted, deactivated or deleted, and their login cannot be reset. The check is part of the SQL statement itself, so two simultaneous changes cannot both pass.

### Registration

- Answers are "Ich komme", "Vielleicht" and "Ich kann nicht", with an optional comment. No answer is shown separately.
- Mentors answer per event, not per workshop. Answers close when the event starts, or at the end of the day if it has no time. Organizers can correct answers later.
- **Answers stay valid when an event is moved** to another date, time or place. After saving, the form says so and lists everybody who answered yes or maybe, so the organizer can ask them.

### Everyday tasks

| Task | Steps |
|---|---|
| Enter the dates of a term | One form, up to 30 dates, "publish now" or keep as drafts |
| Repeat an online workshop next week | "Duplicate" on the event: choose new dates, all workshops are copied. The join link is copied too, with a reminder to check it |
| Cancel two hours before | The dialog asks for a public reason, lists everybody who answered yes or maybe, and offers a German message to copy into the chat. **Nobody is notified automatically**, and the dialog says so |

### Screens

```
/mentoren-bereich                upcoming events, one-click answer, who else comes
/mentoren-bereich/termine/neu    one or several dates in one step
/mentoren-bereich/termine/:id    event and its workshops, duplicate, cancel
/mentoren-bereich/team           people, roles, invitation links
/mentoren-bereich/orte           locations
```

Pages are rendered on the server. React islands handle the answer buttons and the edit forms, and they send JSON to these endpoints:

| Route | Purpose |
|---|---|
| `POST /api/events`, `PUT` and `DELETE /api/events/:id` | Create with 1 to 30 dates, change, delete a draft |
| `POST /api/events/:id/workshops`, `PUT` and `DELETE /api/workshops/:id` | Workshops |
| `PUT /api/events/:id/registration` | Own answer |
| `PUT /api/events/:id/registrations/:personId` | Answer for somebody else |
| `POST /api/locations`, `PUT /api/locations/:id` | Locations |
| `POST /api/events/:id/duplicate` | Copy an event with its workshops to 1 to 30 dates |
| `POST /api/people`, `PATCH /api/people/:id` | People, role, active flag |
| `PATCH /api/me` | Own public name |
| `DELETE /api/people/:id/login`, `DELETE /api/people/:id` | Reset a login, delete a person (section 8) |
| `POST /api/people/:id/invitations`, `DELETE /api/invitations/:id` | Create or revoke an invitation link |
| `POST /api/contact` | Contact form, the only endpoint without sign-in (section 10) |

- Errors have the form `{ "error": { "code", "message", "fields" } }` with a German message. The form keeps its input.
- Except for the contact form, endpoints accept only `application/json`. A plain HTML form on another website cannot send that.
- D1 allows [100 values per statement](https://developers.cloudflare.com/d1/platform/limits/). Creating or copying up to 30 dates therefore writes one statement per row, all in one batch.
- **Two people edit the same event:** each save sends the version it started from (`rev`). If someone else saved first, the server answers 409 and the form shows who it was.
- Texts are Markdown without raw HTML and **without images**, because an image could load a foreign host for every visitor. Links must start with `https://`.
- No audit log. `updated_by`, cancelling instead of deleting, and D1's 7-day restore are enough for two or three editors.

### Relation to other club apps

Locker and Stempelpass have their own events and visits. This database holds no data about children. Event ids stay stable, so another app can refer to them later.

## 7. Sign-in

**Better Auth 1.7 without extra role plugins.** It ran with Astro, D1 and Drizzle under workerd against a mock identity provider [tested]. Complete sign-ins with the real providers are still untested. The design follows the [current docs](https://better-auth.com/llms.txt); a configuration sketch is in appendix B.

| Requirement | Better Auth feature | Our part |
|---|---|---|
| Entra group | [`validateUserInfo`](https://better-auth.com/docs/concepts/users-accounts#callbacks), called at every sign-in | Compare tenant id and group object id |
| Invitation only | The same check; [`additionalData`](https://better-auth.com/docs/concepts/oauth) carries the token through the redirect | `invitations` table |
| Roles | none | `people.role` |
| Remove access | [Session hook](https://better-auth.com/docs/concepts/database#database-hooks) | `people.active`, read on every request |
| First organizer | none | One documented SQL statement, also the way back in if everybody is locked out |

The admin and organization plugins were considered. The first adds endpoints for impersonating users and setting passwords, the second matches invitations by email address. A small table of our own is simpler and safer.

### Entra group

- Single-tenant app registration. The token contains the [`groups` claim](https://learn.microsoft.com/en-us/security/zero-trust/develop/configure-tokens-group-claims-app-roles) for security groups. The docs name Entra ID P1 only for assigning groups to an application, which we do not do.
- The tenant is shared with other dojos, so membership in the tenant alone never grants access.
- A group member gets a `people` row with the role mentor at the first sign-in. If the person already exists, an invitation link connects the club account to that person instead of creating a duplicate (not tested yet). If that link is expired or used, the sign-in is refused with an explanation, because silently creating a second person would be hard to repair.
- **Names:** the full Entra name is visible in the mentor area only. The public name starts as the first name, and mentors can change it. It appears publicly only when an organizer lists the person on a workshop.
- Entra leaves the group list out of the token for people in more than 200 groups. They would be refused.
- The client secret expires. Its date goes into the private list described in section 10 and the club calendar.

### Private accounts

1. An organizer adds a person and copies a link, `/einladung#<token>`. The part after `#` never reaches the server log, and the page removes it from the address bar. The database stores only a hash. The link works once, for 14 days, and can be revoked.
2. The mentor opens it and signs in with a personal Microsoft account, Google or GitHub. Links sent by chat may open in the chat app's built-in browser, where [Google refuses to sign people in](https://developers.googleblog.com/upcoming-security-changes-to-googles-oauth-20-authorization-endpoint-in-embedded-webviews/). The page therefore explains how to open it in the normal browser and offers a button that copies the full link, even after the address bar was cleaned.
3. Later sign-ins need no link.

A club account outside the group cannot be invited. The error page says so and asks the mentor to use a private account or to have an organizer add them to the group.

**One person, one login.** A new link revokes the older open ones. A person who already has a login cannot be invited again; otherwise a second link could take over somebody's account. For a lost or changed account, an organizer uses "Login zurücksetzen" and creates a new link. The person keeps name, role and answers.

**Interrupted sign-ins.** D1 has no transactions that Better Auth could use. If the invitation or the `people` row fails after the login was created, our code deletes the login again. Without that, the person stayed locked out even with a new invitation [tested].

**Email addresses never decide about access.** Providers can deliver addresses they have not verified. An uninvited person sees a page explaining how to get an invitation, not a bare error.

### Sessions

- A session lasts 30 days and is not extended. The 11 dates in the current data are spread over six months, so with 7 days a mentor would sign in for almost every answer.
- **The price:** the group is checked only at sign-in, so removing somebody only from the Entra group takes effect after up to 30 days.
- **Immediate removal:** an organizer deactivates the person, and the next request is refused [tested].
- Provider tokens, IP address and browser are not stored with the account or session, also not at later sign-ins [tested].
- Every signed-in or API response is sent with `Cache-Control: private, no-store`, including redirects. On every write, our endpoints compare the `Origin` header with the configured address and refuse a request without one, because Better Auth protects only its own endpoints.

## 8. Design, accessibility, privacy

### Design

The look stays: white pages, the blue `#129ad4`, Open Sans, centered headings with the short line, cards and dark bands, as about 20 Tailwind tokens. Text on the blue, green and orange tones is too pale today (contrast 2.3 to 3.2, required 4.5). Those tones get darker for text only.

Improvements for the first release:

1. **Tutorials:** title first, then a contents list beside the text on desktop and folded on phones; links to the previous and next tutorial.
2. **Images:** real alt texts and sizes that fit the screen. In a local test, converting the images alone would take one 5.4 MB tutorial page to about 1.5 MB.
3. **Dates as cards** with date, time, place, map link and an online or in-person badge.
4. **PDF cards** become real links that work with the keyboard and show the file size.
5. **Mentors page** in a compact form. Today it is more than 14,000 pixels long on a phone. The biographies fold.

**Phones come first.** Every page is designed for a 360-pixel-wide screen and then extended for larger ones. All 34 pages checked on today's site are wider than such a screen and can be pushed sideways.

| Topic | Rule |
|---|---|
| Width | The page never scrolls sideways. Code blocks and tables scroll inside their own box; long links wrap; videos and demos shrink with the screen |
| Text next to images (`:::bild`) | On phones the image goes above or below the text at full width. A tap opens the original, because Scratch blocks in screenshots are hard to read when small |
| Touch | Buttons and menu entries are at least 44 pixels high. Nothing depends on hovering. Input fields use 16-pixel text, otherwise iPhones zoom in |
| Code | A "Kopieren" button on every code block, because selecting code by touch is tedious |
| Demos that need a keyboard | A note before the start: "Dieses Spiel braucht eine Tastatur" |
| Mobile data | Phones get smaller image files, and images further down load only when needed. PDF cards show the file size |
| Dates page | Date, time and place are visible without scrolling sideways or opening anything; the address opens the map app |

**The mentor area on phones.** Answering is the most frequent task, so the next event and its three buttons are visible without scrolling, and one tap saves. Organizers can also do everything on a phone: forms have one column, lists become cards instead of wide tables, and the message for a cancellation can be copied or handed to the chat app through the phone's share menu.

**New photos.** Rainer put 27 photos and a 6-second video into the folder `new-images`, next to the two repositories. Twenty of them (`7618_…` and `7743_…`) are scans of analog film. Their grain and warm colors are intended, so they are only cropped and scaled, never sharpened, denoised or color-corrected. Using them is optional: where one fits, it can replace an older hero or info picture without changing the layout. No milestone depends on them. All photos were taken at events where kids and parents agreed to photos (confirmed by Rainer). The Dynatrace logo in some of them is welcome, because Dynatrace is a loyal, long-term sponsor; it is not cropped out or blurred.

**Photos are published without metadata.** All seven phone pictures and the video contain the GPS position. The original files stay in the folder outside the repository; only scaled copies without metadata are committed. The conversion script also removes metadata from the pictures it takes over, without changing their addresses. A content check refuses a picture with a GPS position.

Later: one filterable "Alle Übungen" page, a calmer first screen on the home page, print styles.

The public site ships only small scripts and no React. The mentor area starts with native date and time fields and our own styles. shadcn/ui components can be added one by one when needed.

### Accessibility

Target: WCAG 2.2 AA for the site itself. Old tutorials improve step by step. Every page type is checked with axe in CI, plus one manual test with keyboard and 200% zoom before launch, and one on a real iPhone and a real Android phone.

### Privacy

- **No foreign hosts when a page loads.** Today it is 12 or 13 per page. Fonts and icons are served from our own site. Videos and external demos start after a click.
- **No analytics** and no cookies except the mentor session. By the [authority's FAQ](https://dsb.gv.at/faqs/datenschutz-cookies), no banner is then needed; the club confirms this. Cloudflare Web Analytics must be switched off explicitly.
- **Impressum and Datenschutz** pages: the club provides or approves the text before launch.
- **Mentor data:** name, role, sign-in account and answers. The rate limit also stores IP addresses for a short time, which belongs in the privacy text.
- **A daily job deletes** answers 12 months after the event, and expired sessions, invitations and rate limit entries. The team page marks people who were deactivated more than 12 months ago, and an organizer deletes them. A job cannot do this safely, because a person who is still in the Entra group would come back as an active mentor.
- **Deleting a person** replaces mentions on workshops with a plain name or removes them, then deletes the person **and** the login in one batch. Deleting only the person would lock that login out for good [tested]. Group members must be removed from the Entra group first, or they return as new mentors at the next sign-in. Restore points keep deleted data for 7 or 30 more days, and exports until they are replaced.
- **Public mentor profiles** stay in Git. Each person is asked once whether the profile is still wanted.

## 9. Quality assurance

All tools below were tried together on a small test project [tested].

| Need | Choice |
|---|---|
| Type checking | TypeScript 7.1, strictest Astro preset, `@astrojs/ts-content-mapper`: one `tsc` run covers `.ts`, `.tsx` and `.astro` |
| Linting and formatting | **Biome 2.6**, version pinned |
| Unit and integration tests | Vitest 5 with `@cloudflare/vitest-plugin`, inside workerd, with the real migrations on a local D1 |
| Component tests | Vitest browser mode, only for components with state: answer buttons, event form, workshop editor |
| End-to-end tests | Playwright against the built site under workerd, with axe: Chromium at desktop and phone size, and the most important journeys in WebKit, the engine of Safari, at iPhone size |

**Why Biome and not ESLint:** both found the planted errors in general. ESLint's TypeScript plugin does not install with TypeScript 7, one accessibility plugin works only as a fork, and the setup needs 168 packages instead of 2. Biome's support for `.astro` is still experimental and misses a forgotten `await` there, which the rule in section 4 covers.

**Why not `astro check`:** it refuses TypeScript 7 and announces its own end. The replacement is young. If it causes trouble, TypeScript 6 with `astro check` is a tested fallback.

### Most important tests

| Case | Level |
|---|---|
| Every write endpoint as anonymous, mentor, organizer and deactivated person, in one table. A new endpoint without an entry fails | Worker |
| Tenant member outside the group is refused; expired, used and revoked invitations fail; a second link cannot take over a person | Worker |
| An interrupted first sign-in can be repeated; no provider token is stored after a second sign-in | Worker |
| Each provider's sign-in with the profile format it really sends, for example Microsoft's `sub` instead of `id` (appendix B) | Worker |
| Every migration on a filled database keeps the number of rows in all other tables | Worker |
| Role change and deactivation work on the next request; the last organizer is protected, also against a login reset | Worker |
| "Upcoming" and the closing time of answers, around midnight and both clock changes | Worker |
| Drafts never appear publicly; an event text with an image or script shows neither | Worker, end-to-end |
| A join link is not in the public HTML before the 24 hours, also around both clock changes | Worker |
| Mentor pages and endpoints answer only on the mentor address; a write request from the tutorials' address is refused | Worker |
| Two organizers edit the same event; the second save is refused | Worker |
| Organizer creates, publishes and cancels an event; the public page follows | End-to-end |
| Signed-in responses are never cacheable | End-to-end |
| Every old URL works | Build check |
| One page per type: axe, no foreign hosts, size limit, readable without JavaScript, not wider than a 360-pixel screen | End-to-end |
| A mentor answers and an organizer creates and cancels an event at phone size | End-to-end |

**Signing in during tests:** Playwright writes a session into the local test database. The built application contains no test sign-in. For developers there is a "sign in as" route that exists only in `astro dev`; CI checks that it is missing from the build.

**Left out on purpose:** a coverage target, visual regression tests, Lighthouse in CI, pre-commit hooks. Every fixed bug gets a test instead.

### Checks for content authors

Someone who edits one file on github.com sees a German message at the right line of the pull request, for example: *Das Bild "./fehlt.jpg" gibt es nicht. Liegt es im selben Ordner wie diese Datei?* Astro itself does not name the Markdown file for a missing image, so a small script of our own does this.

| Blocks the merge | Only warns |
|---|---|
| Invalid front matter, picture with a GPS position, missing image, broken internal link, file over 24 MiB, lost old URL, leftover `:::` | Image over 1 MB, Markdown style, dead external links (monthly report) |

Pull requests that change only content run the content checks, the build and the URL check, but no unit, component or end-to-end tests. A one-page German guide with a template folder explains how to fix a typo and how to add a tutorial with images.

### Dependencies

Dependabot runs monthly with grouped updates, and at once for security fixes. The lockfile is committed and Actions are pinned to commit hashes. `npm audit` is only a report: the current Astro version has two high findings without a usable fix. Node 26 LTS.

## 10. Environments, deployment, operations

| Environment | Database | Sign-in |
|---|---|---|
| Local | Local file with sample events | Test users, no accounts needed |
| Production | EU database | Real |

**No preview per pull request in version 1.** It would need its own database, build and credentials for a handful of contributors. Authors see their text in GitHub's preview or with `npm run dev`. Before launch, the public pages run under the `workers.dev` address and later `linz-neu.coderdojo.net`. The mentor area uses its final address from the start.

A contributor needs Node and Git, then `npm ci`, `npm run setup` and `npm run dev`.

```
Pull request   content checks → type check, Biome, tests → build → URLs and links → end-to-end tests
main           the same → database migrations → deploy the tested build → smoke test
```

- Pull requests get all checks but no secrets.
- "The tested build" means `cf build` once, then `cf deploy --prebuilt` with the output of the same run. Texts in the configuration end up in that output, so the site address is declared as a secret; otherwise local tests would use the production address [tested].
- Only one deployment runs at a time (`concurrency` in GitHub Actions), so two merges cannot mix their migrations.
- Migrations only add things. A code rollback does not roll back the database, so columns are removed one release later.
- **Drizzle's generated migrations can delete data.** SQLite cannot change a `CHECK` rule, for example to allow a new event status. Drizzle then rebuilds the table and drops the old one. D1 ignores the generated `PRAGMA foreign_keys=OFF`, so dropping `events` also deleted all answers that belong to it [tested], and [the docs](https://developers.cloudflare.com/d1/sql-api/foreign-keys/) confirm it. CI therefore refuses a migration that contains `DROP TABLE` unless it is on a short list of reviewed exceptions. Such a rebuild first copies the dependent tables, and an export is made before it runs.
- **The deployment token cannot touch the DNS.** It belongs to the account, not to a person, and may only edit [this one Worker](https://developers.cloudflare.com/workers/authorization/) and D1 databases. The docs do not say whether a token can be limited to one database. An administrator creates the Worker, the database, the DNS records and the routes once by hand. The token sits in a GitHub environment that only the `main` branch can use.
- **After changing from the free to the paid plan, deploy once more.** Versions uploaded earlier [keep the old CPU limit](https://developers.cloudflare.com/workers/platform/limits/).
- **Backup:** D1 restores any minute of the last [7 days](https://developers.cloudflare.com/d1/reference/time-travel/) (30 on the paid plan). An export goes to the club's SharePoint twice a year and before large changes, never into the public repository. Only the two newest exports are kept.
- **Account:** it also holds the DNS of other dojos, and every Super Administrator can read the mentor database. So only people who run this website keep that role, at least two of them. Others get a role for DNS only. Multifactor is enforced for the whole account. On the free plan, use beyond the limits is refused, not billed. On the paid plan we set a spending limit, which is [not an exact ceiling](https://developers.cloudflare.com/billing/manage/spend-management/).
- **Contact form:** it stays on the home, mentors and sponsoring pages and posts to `/api/contact`. The Worker sends the message to one confirmed club address through Cloudflare Email, which is [free for verified addresses](https://developers.cloudflare.com/email-service/platform/pricing/). The visitor is the `Reply-To`. A hidden field and a rate limit in the database come first, Turnstile only if spam arrives.
- **Mail setup on a subdomain of its own.** Cloudflare Email sends only from a registered domain. Registering `coderdojo.net` itself would add a DMARC record with `p=reject` that applies to every dojo without a record of its own, so other servers could start to reject their mail. Cloudflare can [register a subdomain instead](https://developers.cloudflare.com/email-service/configuration/subdomains/), for example `web.linz.coderdojo.net`. All new records, including DMARC, then sit below that name and touch nobody else's mail. The form sends from `formular@web.linz.coderdojo.net`. Never register `coderdojo.net` or `linz.coderdojo.net` for this.
- **Logs:** Workers Logs are switched on to find errors. They are [kept for up to 7 days](https://developers.cloudflare.com/workers/observability/logs/workers-logs/) and may be stored outside the EU. Our code never logs names, addresses or tokens, but Cloudflare's own request entries can contain visitors' IP addresses. The privacy page mentions this.
- **Monitoring:** a free external service requests `/`, `/termine` and the mentor area's sign-in page and mails two people when one fails.
- **Runbook in the repository:** deployment, rollback, restore, first organizer, and what to do when nobody can sign in. A private list in the club's SharePoint names the owner, second person and expiry date for Cloudflare, payment card, GitHub, Entra and Google.

## 11. Domain and cutover

The website runs in the Cloudflare account that already holds the zone `coderdojo.net`. The mentor address is new, so it can go live at any time. The rest of this section is about the public address.

The switch itself is small: the four address records of `linz` stay as they are and only change from "DNS only" to "proxied". A Worker route for `linz.coderdojo.net/*` then answers instead of GitHub Pages. MX and TXT records are not touched. **This part comes from the [documentation](https://developers.cloudflare.com/workers/configuration/routing/routes/)** and is tested with a second name first.

**Preparation, without effect on the live site**

1. Create a proxied record and a route for `linz-neu.coderdojo.net`. The free certificate covers only one level, so `neu.linz.coderdojo.net` would not work. The same is true for the mentor address.
2. Test pages, visitor IP address, and whether static files stay free of Worker calls. Check that no zone-wide rule of the other dojos affects the site.
3. Import the upcoming events once. Organizers use the mentor area with real dates for a while.
4. Create the route for `linz.coderdojo.net/*`. It has no effect while the records are "DNS only".
5. Create two rules for our hosts only, because the zone-wide switches would also change other dojos' sites:
   - A [redirect](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/) from `http` to `https`. GitHub Pages does this today. Static files never reach our code, so the Worker cannot do it.
   - A [configuration rule](https://developers.cloudflare.com/rules/configuration-rules/settings/) that switches off email obfuscation, which is on by default and would add a script and hide `info@…` from visitors without JavaScript. Check there for other features that change pages.

**Cutover, at a quiet hour**

1. Final import. It only adds events with an unknown `legacy_id` and lists events on the same date for a manual check, so it never overwrites or duplicates what organizers entered. From now on no edits in MongoDB or YAML.
2. Switch the four address records of `linz` to **proxied**. The [first one already moves all traffic](https://developers.cloudflare.com/dns/proxy-status/), so do them in one go.
3. Smoke test, including `http://` addresses and the links to the mentor area. Check that MX and TXT still answer.
4. Switch off the `workers.dev` address, `linz-neu` and the version addresses in `cloudflare.config.ts`. Otherwise a second copy of the site stays public, and a switch in the dashboard alone comes back with the next deployment.
5. The same day, disable the webhook in `coderdojo-online`. Otherwise a push still creates Zoom meetings and Discord posts.

**Rollback:** switch **all four** records back to "DNS only". While one is still proxied, all traffic stays on the new site. The mentor area keeps working. GitHub Pages stays unchanged for some weeks. Its certificate may not renew while Cloudflare is in front [assumption], so this way back does not stay open forever. Dates entered after the cutover would then have to be added to the old system by hand.

**Later,** when the old site is archived, replace the four records and the route by a [Custom Domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/), which is Cloudflare's recommendation when no other server is behind the Worker.

**Switching off the old systems**

1. Ask whether the Discord bot or the Stempelpass still reads the events API, and watch the Function's log for 2 to 4 weeks to find unknown users.
2. Stop the Function, then remove Service Bus and its stored credentials.
3. Remove both Logic Apps. The one for registrations has no form any more and can go now.
4. Check what else is in the MongoDB, and save any short links and their targets for the second stage. Then delete it last.
5. Keep the host `meet.coderdojo.net`. The Locker's address points to it. The short links it once served no longer work (appendix C).

**Second stage: link shortener.** `meet.coderdojo.net/<name>` can become a small table in the same database, a page for organizers in the mentor area, and a route of the same Worker that only redirects. It gets its own short design first. Two things are known already:

- `locker.coderdojo.net` is an alias of `meet.coderdojo.net`. It must point directly to its server before `meet` moves, otherwise the Locker goes offline.
- Where the old short links are stored has not been checked. Nobody should delete the old server or its data before they are saved.

## 12. Milestones

| # | Result | Done when |
|---|---|---|
| 1 | **Foundation:** project, checks, first deployment, mentor address | CI is green; CPU time of sign-in and `/termine` is measured on Cloudflare; the free or paid plan is chosen |
| 2 | **Content:** script, templates, all pages | Every old URL passes, with a placeholder for `/termine`; 15 page pairs compared by eye, each also at phone size; no tutorial page is wider than a 360-pixel screen |
| 3 | **Events:** import, `/termine`, mentor area with test users | The permission table passes; the import was checked against the live dates |
| 4 | **Real sign-in and trial:** Entra, personal Microsoft, Google, GitHub, invitations, on the final mentor address | A group member, a tenant member outside the group and an invited guest per provider were tested for real; two organizers did the three everyday tasks of section 6 on a phone and a laptop |
| 5 | **Launch:** legal pages, contact form, domain test, monitoring, cutover | The live address serves the new site; a second person followed the runbook once |
| 6 | **Clean-up:** old systems off, old repository archived, Custom Domain | No unknown API callers for 2 weeks |

Milestones 2 and 3 can run in parallel. Milestone 1 can start locally; an administrator is needed only for the first deployment and the CPU measurement. The measurement should happen before milestone 4, because it could change the plan or the sign-in library.

## 13. Risks

| Risk | Response |
|---|---|
| Sign-in exceeds the free CPU limit | Measure in milestone 1. The paid plan solves it |
| Domain setup differs from the docs | Test with a second name; the rollback is switching four records back |
| A generated migration deletes answers | CI refuses `DROP TABLE`; migrations are tested on a filled database |
| A mistake in the shared account affects other dojos | Token without DNS rights, few Super Administrators, mail only on our own subdomain, rules for our host instead of zone-wide switches |
| Young tools: `cf`, adapter 15, Sätteri, the type-check mapper | Exact versions, grouped updates, tests against the built site, tested fallbacks for Markdown and type checking |
| Security hole in Better Auth | Follow its advisories, update at once |
| Mentors keep answering in chat | One click to answer; organizers can enter answers |
| Organizers forget the link of an online workshop | Warning when publishing without a link |
| A mentor's "yes" no longer fits a moved event | The form lists who answered; the organizer asks them |
| Only one person knows the setup | Two administrators, runbook, monitoring that mails two people |
| Payment card expires while the paid plan is needed | Date in the private list, reminders to two people |
| GitHub pauses scheduled workflows in public repositories after 60 days without activity | Only the monthly link report depends on it; it can be started by hand |

---

## Appendix A: Database schema

Ran with its constraints in local SQLite. `user` is Better Auth's table; Better Auth also creates `session`, `account`, `verification` and `rateLimit`.

```sql
CREATE TABLE people (
  id            TEXT PRIMARY KEY,                       -- UUID
  user_id       TEXT UNIQUE REFERENCES user(id) ON DELETE SET NULL, -- NULL = no login yet
  display_name  TEXT NOT NULL CHECK (length(display_name) BETWEEN 1 AND 60), -- shown publicly
  full_name     TEXT,                                   -- mentor area only
  role          TEXT NOT NULL DEFAULT 'mentor' CHECK (role IN ('mentor','organizer')),
  active        INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  deactivated_at TEXT,
  profile_slug  TEXT UNIQUE,                            -- file name in content/mentoren
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
) STRICT;

CREATE TABLE invitations (
  id            TEXT PRIMARY KEY,
  token_hash    TEXT NOT NULL UNIQUE,                   -- SHA-256; the link is shown once
  person_id     TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  created_by    TEXT REFERENCES people(id) ON DELETE SET NULL,
  created_at    TEXT NOT NULL,
  expires_at    TEXT NOT NULL,
  accepted_at   TEXT,
  revoked_at    TEXT
) STRICT;
CREATE UNIQUE INDEX invitations_open ON invitations(person_id) WHERE accepted_at IS NULL AND revoked_at IS NULL;

CREATE TABLE locations (
  id            TEXT PRIMARY KEY,                       -- readable: 'grand-garage'
  name          TEXT NOT NULL UNIQUE,
  detail        TEXT,                                   -- '2. Stock'
  address       TEXT NOT NULL,
  website_url   TEXT CHECK (website_url LIKE 'https://%'),
  maps_url      TEXT CHECK (maps_url LIKE 'https://%'),
  default_start TEXT CHECK (default_start IS strftime('%H:%M', default_start) AND default_start < '24:00'), -- prefills the form only
  default_end   TEXT CHECK (default_end IS strftime('%H:%M', default_end) AND default_end < '24:00'),
  active        INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1))
) STRICT;

CREATE TABLE events (
  id            TEXT PRIMARY KEY,
  event_date    TEXT NOT NULL CHECK (event_date IS date(event_date)), -- Vienna calendar date
  start_time    TEXT CHECK (start_time IS strftime('%H:%M', start_time) AND start_time < '24:00'), -- Vienna wall time
  end_time      TEXT CHECK (end_time IS strftime('%H:%M', end_time) AND end_time < '24:00'),
  title         TEXT,                                   -- NULL = regular CoderDojo
  location_id   TEXT REFERENCES locations(id) ON DELETE RESTRICT,
  is_online     INTEGER NOT NULL DEFAULT 0 CHECK (is_online IN (0,1)),
  status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','cancelled')),
  signup        TEXT NOT NULL DEFAULT 'not_needed' CHECK (signup IN ('not_needed','external')),
  signup_url    TEXT CHECK (signup_url LIKE 'https://%'),
  public_note   TEXT,                                   -- Markdown
  cancel_reason TEXT,                                   -- shown publicly while cancelled
  internal_note TEXT,                                   -- all signed-in mentors
  legacy_id     TEXT UNIQUE,                            -- MongoDB _id, for a repeatable import
  rev           TEXT NOT NULL,                          -- random, new on every save
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  updated_by    TEXT REFERENCES people(id) ON DELETE SET NULL,
  CHECK ((start_time IS NULL) = (end_time IS NULL)),
  CHECK (start_time IS NULL OR start_time < end_time),
  CHECK ((signup = 'external') = (signup_url IS NOT NULL)),
  CHECK (cancel_reason IS NULL OR status = 'cancelled'),
  CHECK (is_online = 0 OR location_id IS NULL),
  CHECK (status = 'draft' OR is_online = 1 OR location_id IS NOT NULL)
) STRICT;
CREATE INDEX events_date ON events(event_date, status);  -- deliberately not unique

CREATE TABLE workshops (
  id               TEXT PRIMARY KEY,
  event_id         TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  short_code       TEXT NOT NULL CHECK (length(short_code) BETWEEN 2 AND 40
                                        AND short_code NOT GLOB '*[^A-Za-z0-9_-]*'),
  title            TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
  start_time       TEXT NOT NULL CHECK (start_time IS strftime('%H:%M', start_time) AND start_time < '24:00'),
  end_time         TEXT NOT NULL CHECK (end_time IS strftime('%H:%M', end_time) AND end_time < '24:00'),
  mode             TEXT NOT NULL CHECK (mode IN ('in_person','online')),
  join_url         TEXT CHECK (join_url LIKE 'https://%'),
  target_audience  TEXT,
  description      TEXT,                                -- Markdown, no raw HTML
  prerequisites    TEXT,                                -- Markdown, no raw HTML
  cancelled        INTEGER NOT NULL DEFAULT 0 CHECK (cancelled IN (0,1)),
  rev              TEXT NOT NULL,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL,
  updated_by       TEXT REFERENCES people(id) ON DELETE SET NULL,
  CHECK (start_time < end_time),
  CHECK (mode = 'online' OR join_url IS NULL)
) STRICT;
CREATE UNIQUE INDEX workshops_code ON workshops(event_id, short_code COLLATE NOCASE);

CREATE TABLE workshop_mentors (
  workshop_id   TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
  position      INTEGER NOT NULL,
  person_id     TEXT REFERENCES people(id) ON DELETE RESTRICT,
  guest_name    TEXT CHECK (length(guest_name) BETWEEN 1 AND 80),
  PRIMARY KEY (workshop_id, position),
  UNIQUE (workshop_id, person_id),
  CHECK ((person_id IS NULL) <> (guest_name IS NULL))
) STRICT;
CREATE INDEX workshop_mentors_person ON workshop_mentors(person_id);

CREATE TABLE registrations (
  event_id      TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  person_id     TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  status        TEXT NOT NULL CHECK (status IN ('yes','maybe','no')),  -- no row = no answer
  comment       TEXT CHECK (length(comment) <= 300),
  updated_at    TEXT NOT NULL,
  updated_by    TEXT REFERENCES people(id) ON DELETE SET NULL,  -- differs if an organizer entered it
  PRIMARY KEY (event_id, person_id)
) STRICT;
CREATE INDEX registrations_person ON registrations(person_id);
```

**Drizzle and this SQL.** Drizzle generates the `CHECK` rules, the partial index and `COLLATE NOCASE`, but not `STRICT` [tested]. We add `STRICT` by hand in the first migration. A later rebuild of a table would lose it again, one more reason for the rule about `DROP TABLE` in section 10.

Rules checked in code: an online event has no in-person workshops; a duplicate within the same event needs a new short code; changing a location's default times never changes existing events; a multi-day event is one row per day.

Replacing `workshop_mentors` happens in one D1 batch with the workshop update. An `UPDATE` that matches no row does not undo the batch, so the other statements must also depend on the new `rev`. That is why `rev` is random and not a counter.

## Appendix B: Better Auth configuration sketch

Shortened from the tested project.

```ts
export const authOptions = {
  baseURL: env.BETTER_AUTH_URL, secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "sqlite", schema }),            // docs/adapters/drizzle
  session: { expiresIn: 30 * 86400, disableSessionRefresh: true },          // docs/concepts/session-management
  account: { accountLinking: { disableImplicitLinking: true },             // docs/concepts/users-accounts
    updateAccountOnSignIn: false,                                          // or tokens are stored at the 2nd sign-in
    storeStateStrategy: "cookie" },                                        // or the invitation token lands in the database
  rateLimit: { enabled: true, storage: "database",                         // docs/concepts/rate-limit
    customRules: { "/sign-in/social": { window: 60, max: 30 } } },
  advanced: {
    ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },                 // docs/guides/cloudflare
    backgroundTasks: { handler: waitUntil } },                             // docs/reference/options
  user: { validateUserInfo: async ({ source }) => {                        // docs/concepts/users-accounts#callbacks
    if (source.method !== "oauth") return { error: "method_not_allowed" };
    if (source.action === "link-account") return { error: "linking_disabled" };
    const { providerId, profile } = source.oauth!;
    if (providerId === "microsoft") {
      const p = profile as { tid?: string; groups?: string[] };
      return p.tid === env.CLUB_TENANT_ID && p.groups?.includes(env.MENTOR_GROUP_ID)
        ? undefined : { error: "not_in_mentor_group" };
    }
    if (source.action !== "create-user") return;                           // known private account
    if (!(await openInvitation((await getOAuthState())?.invite))) return { error: "invitation_invalid" };
  } },
  databaseHooks: {                                                         // docs/concepts/database
    /* user.create.after: use up the invitation and connect the person (only if user_id IS NULL),
         or create a person for a group member; on any error delete the user and refuse
       session.create.before: refuse inactive people, drop IP address and browser
       account.create.before: do not store provider tokens */ },
  socialProviders: {
    microsoft: { tenantId: env.CLUB_TENANT_ID, clientId, clientSecret,     // docs/authentication/microsoft
      disableIdTokenSignIn: true,
      disableDefaultScope: true, scope: ["openid", "profile", "email"],    // docs/concepts/oauth
      mapProfileToUser: (p) => ({ email: p.email ?? `${p.oid}@entra.placeholder.invalid` }) },
    google: { ..., disableIdTokenSignIn: true }, github: { ... } },
  plugins: [genericOAuth({ config: [{ providerId: "microsoft-personal", clientId, clientSecret,  // docs/plugins/generic-oauth
    authorizationUrl: "https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize",
    tokenUrl: "https://login.microsoftonline.com/consumers/oauth2/v2.0/token",
    userInfoUrl: "https://graph.microsoft.com/oidc/userinfo", scopes: ["openid", "profile", "email"], pkce: true,
    accountSubject: ({ profile }) => profile.sub,                          // required, see below
    mapProfileToUser: (p) => ({ email: p.email ?? `${p.sub}@ms-personal.placeholder.invalid` }) }] })],
  onAPIError: { errorURL: "/anmelden" },                                   // our German page instead of Better Auth's
} satisfies BetterAuthOptions;
```

- D1 has no interactive transactions, so Better Auth's `transaction` option stays off. The invitation is used up with one conditional `UPDATE … RETURNING`; two simultaneous attempts gave exactly one session [tested].
- **Personal Microsoft accounts** need a second app registration, because the club's registration admits only its own tenant. The addresses are written out on purpose: with a discovery address, the provider was skipped when Better Auth loads at startup [tested]. With written-out addresses, Better Auth looks for the account id in a field `id`, but Microsoft sends `sub`. Without `accountSubject`, **every** personal Microsoft sign-in failed; with it, invitation and return visit worked against a mock with Microsoft's format [tested].
- Microsoft's `sub` is different for every app registration. If the registration for personal accounts is ever replaced, all those mentors need "Login zurücksetzen". So only its secret and addresses are changed, never the registration itself.
- The sign-in rate limit of Better Auth is 3 requests per 10 seconds and address. At a venue everybody shares one address, hence the custom rule.
- Session cookie caching stays off, because a deactivated person could otherwise remain signed in.
- `npx auth generate` ran out of memory when the Microsoft option `authority` came from `env`. We do not need that option.

## Appendix C: Content migration details

**Converted by script:** folder names, 897 `imgblock`, 80 `highlight`, 4 `alertblock` (`:::hinweis`), 4 `pdf-reader` (`::pdf`), image names with wrong case, unused front matter, covers, redirects. The script can run again until the cutover, so mentors can keep editing the old site.

**Page types to rebuild**

| Page type | Used for | Content |
|---|---|---|
| Start of tutorials | 1 page | Large cards for the main topics |
| List | 33 topic pages | Cards sorted by level, then weight, then title; filter by category where there are several; some lists have text above the cards |
| Tutorial | 81 pages | Title, contents list, text, previous and next |
| Scratch tutorial | 42 pages | The same, plus an overview with picture, description and the number of figures, scripts and variables |
| PDF or link card | 90 entries | No page design needed; the card opens the file or link |
| Mentors | 1 page | Photo and text, sorted by name, and the board members |
| Info, sponsoring, Linz Codes, home | One each | Own templates |
| Dates | `/termine` | From the database |

All pages except the home page have breadcrumbs. Links to other sites open in a new tab, as today.

**Front matter of tutorials** (unknown fields are errors)

| Field | Type |
|---|---|
| `title` | Text, required |
| `description`, `abstract` | Text |
| `level` | Whole number, 0 to 3 (one page uses 10) |
| `weight` | Number for sorting, default 999 |
| `img`, `imgcover`, `imgposition` | Cover picture next to the page, fill the card or show it whole, position |
| `categories` | List for the filter |
| `file` | PDF or link that the card opens |
| `aliases` | Old addresses, each starting with `/` |
| `sprites`, `scripts`, `data`, `players`, `supplementaryMaterial` | Scratch overview |
| `age` | Number |
| `lang` | `en` for the few English pages |

**Manual work**

| File | Reason |
|---|---|
| `scratch/pakete-fangen` | Line break inside a quoted front matter value |
| `termine/_index.md` | Outdated types and Corona text; keep the anchors `#events` and `#virtualCoderDojos` |
| `sponsoring.md` | Bank details component |
| `linz-codes/_index.md` | Internal references and custom blocks |
| `layouts/mentoren/list.html` | The board members are written in the template |
| `scratch/animated-postcard`, `scratch/strasse-queren` | Lists and nested images, check by eye |
| `web/svg-fraktalbaum` | Leftover Jekyll syntax |
| `web/catch-the-treat` | Starter code, finished game and playable version are linked through `meet.coderdojo.net`, which answers with a certificate error and 503. The tutorial cannot be started today. The short links return only with the second stage, so for launch somebody has to find the three original projects and link them directly |
| `static/…/web/en/hangman.md`, `javascript-number-guessing.md` | Published as raw Markdown only |
| Raw HTML with Bootstrap classes | Replace the classes |

**Candidates to drop or archive** (question 4)

| Content | Reason |
|---|---|
| `linz-codes` | Event of August 2021 |
| `web/erste-schritte-mit-hugo` | Teaches Hugo; the API it calls no longer exists |
| `csharp/ant-me` | All lesson links are dead |
| `hour-of-code`, `minecraft/server`, `sonstiges/assembler-hello-world` | Several dead images or downloads |
| `minecraft/plugins/craftbukkit.jar`, about 30 manufacturer PDFs | Check whether the club may redistribute them |

## Appendix D: Rules hidden in the old code

| `main.js` today | New model |
|---|---|
| In-person 16:00 to 18:00; Leonding and Lentos 15:00 to 17:00 | Default times of the location prefill the form; the event stores its own |
| Location contains "hackathon": no time | Times may be empty |
| Workshops exist: event time runs from the first to the last | Same rule for online events |
| Sign-up links for one date in 2024 | `signup = 'external'` with a link |
| Dates where the sentence about registration is missing | Not kept. They show the normal sentence |
| All others: "Keine Anmeldung erforderlich" | `signup = 'not_needed'` |
| `-` means "hide this field" | Empty value |

**Import:** a script reads the saved API answer and prints SQL for review. The date is taken from the first 10 characters and never converted. Times follow the first rule above. An unknown location stops the script. `legacy_id` makes it repeatable: known events are skipped, never changed.

## Appendix E: What was tested, and what was not

| Area | Tested locally | Not tested |
|---|---|---|
| Content | Conversion and build of all 275 pages, redirects and headers in the local Workers server | Visual layout |
| Sign-in | Group check, invitations, simultaneous use, takeover attempt, interrupted sign-in, deactivation, removed group member, personal Microsoft profile format, with a mock provider | Real Entra, Microsoft, Google and GitHub sign-in; "reset login" |
| Platform | Astro, React, Better Auth, Drizzle and D1 together under workerd; server island; own Worker entry with scheduled job; Drizzle's table rebuild; missing cross-origin header | Any deployment, real D1, real CPU limits |
| Quality tools | All tools in section 9 on a small project | Editor support for the type-check mapper, run time in GitHub Actions |
| Domain | Nothing | Everything in section 11, and the limited routes of the mentor address |

Versions: Node 26.14.0, astro 7.5.3, @astrojs/cloudflare 15.0.0, react 19.3.1, better-auth 1.7.32, drizzle-orm 0.45.4, tailwindcss 4.3.5, cf 1.4.0, TypeScript 7.1.2, Biome 2.6.12.

Local CPU time per request, including the local web server and database: empty endpoint 2.3 to 2.5 ms, `/termine` 3.4 ms, session check 5.0 to 5.2 ms, mentor page 5.5 to 5.9 ms, start of sign-in 7.0 ms, sign-in callback 12.6 ms.
