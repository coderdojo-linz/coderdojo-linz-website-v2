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
};

/**
 * One event as an iCalendar file (RFC 5545). People share their calendars, so join links and internal notes stay out.
 * The id never changes, so that calendar apps can replace an older copy when the file is downloaded again.
 */
export function toCalendar(event: CalendarEvent, url: string, now = new Date()): string {
  const { eventDate, times, location } = event;
  const day = compact(eventDate);
  const at = (time: string) => `;TZID=Europe/Vienna:${day}T${compact(time)}00`;
  const running = event.workshops.filter((w) => !w.cancelled);
  const place = [placeName(event), location?.detail, location?.address].filter(Boolean).join(', ');
  const description = [...running.map((w) => `${w.startTime} – ${w.endTime}: ${w.title}`), url].join('\n');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CoderDojo Linz//Website//DE',
    ...(times ? VIENNA.split('\n') : []),
    'BEGIN:VEVENT',
    `UID:${event.id}@linz.coderdojo.net`,
    `DTSTAMP:${compact(now.toISOString()).replace(/\.\d+/, '')}`,
    ...(times
      ? [`DTSTART${at(times.start)}`, `DTEND${at(times.end)}`]
      : [`DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${compact(addDays(eventDate, 1))}`]),
    `SUMMARY:${quote(event.title ? `${SITE_NAME}: ${event.title}` : SITE_NAME)}`,
    ...(place ? [`LOCATION:${quote(place)}`] : []),
    `DESCRIPTION:${quote(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.map(fold).join('\r\n')}\r\n`;
}

export const calendarResponse = (event: CalendarEvent, url: string) =>
  new Response(toCalendar(event, url), {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      // "inline", because iPhones then offer to add the event. With "attachment" they only save a file.
      'content-disposition': `inline; filename="coderdojo-${event.eventDate}.ics"`,
    },
  });
