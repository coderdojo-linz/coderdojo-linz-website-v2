import type { PublicEvent, PublicWorkshop } from './events';
import { placeName } from './place';
import { SITE_NAME } from './site';
import { addDays } from './time';

// Times stay Vienna wall time here too. The calendar app converts them with these rules, which the format requires.
const VIENNA = `BEGIN:VTIMEZONE
TZID:Europe/Vienna
BEGIN:DAYLIGHT
TZOFFSETFROM:+0100
TZOFFSETTO:+0200
TZNAME:CEST
DTSTART:19700329T020000
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU
END:DAYLIGHT
BEGIN:STANDARD
TZOFFSETFROM:+0200
TZOFFSETTO:+0100
TZNAME:CET
DTSTART:19701025T030000
RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU
END:STANDARD
END:VTIMEZONE`;

const quote = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
const compact = (dateOrTime: string) => dateOrTime.replace(/[-:]/g, '');

/** Lines may have 75 bytes. Longer ones continue in the next line after a space, never inside a character. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  let result = '';
  let length = 0;
  for (const character of line) {
    const bytes = encoder.encode(character).length;
    if (length + bytes > 75) {
      result += '\r\n ';
      length = 1;
    }
    result += character;
    length += bytes;
  }
  return result;
}

/** What a calendar entry shows. The mentor area and the public page both have it, so a mentor who uses both gets one entry. */
type CalendarEvent = Pick<PublicEvent, 'id' | 'eventDate' | 'title' | 'otherLocation' | 'isOnline' | 'times'> & {
  location: Pick<NonNullable<PublicEvent['location']>, 'name' | 'detail' | 'address'> | null;
  workshops: Pick<PublicWorkshop, 'title' | 'startTime' | 'endTime' | 'cancelled'>[];
  /** Only the feed contains cancelled events. */
  cancelled?: boolean;
  cancelReason?: string | null;
};

/**
 * People share their calendars, so join links and internal notes stay out. The id never changes, so that calendar apps
 * can replace an older copy.
 */
function toEntry(event: CalendarEvent, url: string, now: Date): string[] {
  const { eventDate, times, location } = event;
  const day = compact(eventDate);
  const at = (time: string) => `;TZID=Europe/Vienna:${day}T${compact(time)}00`;
  const running = event.workshops.filter((w) => !w.cancelled);
  const place = [placeName(event), location?.detail, location?.address].filter(Boolean).join(', ');
  const title = event.title ? `${SITE_NAME}: ${event.title}` : SITE_NAME;
  const details = event.cancelled ? [event.cancelReason] : running.map((w) => `${w.startTime} – ${w.endTime}: ${w.title}`);
  const description = [...details, url].filter(Boolean).join('\n');
  return [
    'BEGIN:VEVENT',
    `UID:${event.id}@linz.coderdojo.net`,
    `DTSTAMP:${compact(now.toISOString()).replace(/\.\d+/, '')}`,
    ...(times
      ? [`DTSTART${at(times.start)}`, `DTEND${at(times.end)}`]
      : [`DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${compact(addDays(eventDate, 1))}`]),
    // Not every calendar app shows the status, so the title says it too.
    ...(event.cancelled ? ['STATUS:CANCELLED'] : []),
    `SUMMARY:${quote(event.cancelled ? `Abgesagt: ${title}` : title)}`,
    ...(place ? [`LOCATION:${quote(place)}`] : []),
    `DESCRIPTION:${quote(description)}`,
    'END:VEVENT',
  ];
}

const toFile = (lines: string[]) =>
  `${['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CoderDojo Linz//Website//DE', ...lines, 'END:VCALENDAR'].map(fold).join('\r\n')}\r\n`;

/** One event as an iCalendar file (RFC 5545). */
export const toCalendar = (event: CalendarEvent, url: string, now = new Date()) =>
  toFile([...(event.times ? VIENNA.split('\n') : []), ...toEntry(event, url, now)]);

/** All events for people who subscribe. Their calendar app copies every change, also when an event disappears. */
export const toFeed = (events: PublicEvent[], url: string, now = new Date()) =>
  toFile([
    // The old and the new name of the same two properties. Not every app respects the wish for an hourly update.
    `NAME:${SITE_NAME}`,
    `X-WR-CALNAME:${SITE_NAME}`,
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    'X-PUBLISHED-TTL:PT1H',
    ...VIENNA.split('\n'), // always, because a calendar without any component is not valid
    ...events.flatMap((event) => toEntry(event, url, now)),
  ]);

const response = (text: string, filename: string) =>
  new Response(text, {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      // "inline", because iPhones then offer to add the event. With "attachment" they only save a file.
      'content-disposition': `inline; filename="${filename}"`,
    },
  });

export const calendarResponse = (event: CalendarEvent, url: string) => response(toCalendar(event, url), `coderdojo-${event.eventDate}.ics`);
export const feedResponse = (events: PublicEvent[], url: string) => response(toFeed(events, url), 'coderdojo-linz.ics');
