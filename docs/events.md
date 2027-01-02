# Events

## Dates and times

- **Dates and times of events are Vienna wall time as text and are never converted.** A `Date` object for an event is a bug waiting for daylight saving or for a visitor in another time zone. Only "now" is converted, by `viennaClock`.
- "Is it over, open, public?" is decided in the Worker, with `now` as a parameter so that tests can set it. SQLite's own clock is UTC and must not take part (a test checks this).
- Texts compare correctly with `<`. `Math.min` turns them into `NaN`.
- Never derive a time from a place or a title. The old website did, and one mistake hid the times of all in-person events for two months. Default times of a place, and 16:00 – 18:00 before a place is chosen, only prefill the form. A new online event gets no such times, because own times win over those of its workshops.

## Rules that are easy to break

- **What is public is a list of allowed fields** (`toPublic`), not a list of hidden ones. A new column is internal until somebody adds it there on purpose.
- Join links lead minors into a video call. They are public only from 24 hours before, and until then they must not be in the HTML at all. Hiding with CSS or in a data attribute is not enough.
- "24 hours before" is the same clock time on the previous day, also when daylight saving changes in between.
- An online event may have no times of its own. Always use `eventTimes`, also for "has it started?".
- **Events with `mentorsOnly` do not exist for the public**, also not as cancelled ones. Public pages and files get their events only through `loadPublic`. Every new public output must do the same.
- Going back to a version from before `mentors_only` (2026-12-29), by rollback or revert, would publish these meetings. Set `status = 'draft'` for them in the database first.
- **A published event always has a place, except a meeting of the mentors.** Families have to know where to go. The place is a row of `locations` or free text in `otherLocation`; use `placeName` wherever it is shown.
- Only drafts and cancelled events can be deleted. Cancelling comes first, because that dialog makes people think of telling the others. Deleting a public one also removes the notice, and the dialog says so.
- Cancelled events stay visible with a public reason, because families may already have planned to come. `/termine` shows the next event that takes place on top, so a cancelled one before it must be mentioned there too.
- Answers survive when an event is moved. The organizer sees whom to ask. Do not reset them silently.
- **Nobody is notified automatically**, and the dialogs say so. If you add notifications, change those texts.
- Several events on one day are normal. Never use the date as a key.
- Anchors such as `/termine/#08.01.2027` and `/termine/#Elektronikbasteln` are in old chat messages and must keep working.

- **Calendar files leave our control.** People share their calendars and copies are never updated, so join links and internal notes must not be in them. The times are wall time with the zone `Europe/Vienna`; do not convert them to UTC. The public file is made from `toPublic`, so it cannot show more than the page.
- **The feed `/termine.ics` is for subscribers**, families as well as websites of partners. An entry is replaced by its `UID` and disappears when it is no longer in the feed, so the id must never change, and a cancelled event stays in the feed as cancelled until it is over. Calendar apps decide how often they load it, some only once a day. Do not promise that a cancellation arrives in time.

## Saving

Two organizers can edit the same event. Forms send the `rev` they started with, and an old one is refused with a message that names the other person. A new kind of editable object needs the same.
