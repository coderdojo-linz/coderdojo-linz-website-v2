// All dates and times of events are Vienna wall time as text: '2027-01-08' and '16:00'. Texts of this form compare
// correctly with < and >, and no conversion means no mistakes around daylight saving. The only conversion in the
// application is viennaClock, which turns "now" into the same form.

export interface WallTime {
  date: string;
  time: string;
}

const clock = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Vienna', dateStyle: 'short', timeStyle: 'short' });

export function viennaClock(now = new Date()): WallTime {
  const [date = '', time = ''] = clock.format(now).split(' ');
  return { date, time };
}

/** Calendar arithmetic. UTC is only a day counter here. */
export function addDays(date: string, days: number): string {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

export function addMonths(date: string, months: number): string {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCMonth(day.getUTCMonth() + months);
  return day.toISOString().slice(0, 10);
}

const isReached = (now: WallTime, date: string, time: string) => `${now.date} ${now.time}` >= `${date} ${time}`;

interface Times {
  eventDate: string;
  startTime: string | null;
  endTime: string | null;
  isOnline: boolean;
}
interface WorkshopTimes {
  startTime: string;
  endTime: string;
  cancelled: boolean;
}

/** An online event without its own times runs from its first to its last workshop that is not cancelled. */
export function eventTimes(event: Omit<Times, 'eventDate'>, workshops: WorkshopTimes[]): { start: string; end: string } | undefined {
  if (event.startTime && event.endTime) return { start: event.startTime, end: event.endTime };
  const running = event.isOnline ? workshops.filter((w) => !w.cancelled) : [];
  if (running.length === 0) return undefined;
  // Times are text, so Math.min is not possible. Biome suggests it anyway; the rule useMathMinMax is off for this reason.
  return {
    start: running.map((w) => w.startTime).reduce((a, b) => (a < b ? a : b)),
    end: running.map((w) => w.endTime).reduce((a, b) => (a > b ? a : b)),
  };
}

/** Mentors can answer until the event starts, or until the end of the day if it has no time. */
export function isAnswerOpen(event: Times, workshops: WorkshopTimes[], now = viennaClock()): boolean {
  const times = eventTimes(event, workshops);
  return times ? !isReached(now, event.eventDate, times.start) : now.date <= event.eventDate;
}

/** An event without a time lasts until the end of the day. */
export const isOver = (eventDate: string, times: { end: string } | undefined, now = viennaClock()) =>
  times ? isReached(now, eventDate, times.end) : now.date > eventDate;

/** Join links are public from the same clock time on the previous day. */
export const isJoinLinkPublic = (eventDate: string, startTime: string, now = viennaClock()) =>
  isReached(now, addDays(eventDate, -1), startTime);

/** heute, morgen, in 10 Tagen */
export function formatDistance(date: string, today = viennaClock().date): string {
  const days = (Date.parse(date) - Date.parse(today)) / 86_400_000;
  return days === 0 ? 'heute' : days === 1 ? 'morgen' : `in ${days} Tagen`;
}

const asDate = (date: string) => new Date(`${date}T12:00:00Z`);
const long = new Intl.DateTimeFormat('de-AT', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const weekday = new Intl.DateTimeFormat('de-AT', { timeZone: 'UTC', weekday: 'short' });

const month = new Intl.DateTimeFormat('de-AT', { timeZone: 'UTC', month: 'long', year: 'numeric' });

/** Fr */
export const formatWeekday = (date: string) => weekday.format(asDate(date)).replace('.', '');
/** Jänner 2027 */
export const formatMonth = (date: string) => month.format(asDate(date));
/** Freitag, 8. Jänner 2027 */
export const formatLong = (date: string) => long.format(asDate(date));
/** 08.01.2027, also used in old links such as /termine/#08.01.2027 */
export const formatDotted = (date: string) => date.split('-').reverse().join('.');
/** Fr 08.01.2027 */
export const formatShort = (date: string) => `${formatWeekday(date)} ${formatDotted(date)}`;
/** Moments such as "last saved" are stored in UTC and shown in Vienna time. */
export const formatMoment = (iso: string) => {
  const { date, time } = viennaClock(new Date(iso));
  return `${formatDotted(date)}, ${time}`;
};
