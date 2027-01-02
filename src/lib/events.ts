import { and, asc, desc, eq, gte, inArray, lt, ne, sql } from 'drizzle-orm';
import { db, newId, nowIso, schema } from './db';
import { ApiError } from './errors';
import { placeName } from './place';
import type { EventRow, LocationRow, RegistrationRow, WorkshopRow } from './schema';
import { addMonths, eventTimes, isAnswerOpen, isJoinLinkPublic, isOver, viennaClock, type WallTime } from './time';
import type { CreateEvents, RegistrationInput, UpdateEvent } from './validation';

const { events, locations, people, registrations, workshopMentors, workshops } = schema;

export interface WorkshopView extends WorkshopRow {
  mentors: { personId: string | null; name: string }[];
}
export interface EventView extends EventRow {
  location: LocationRow | null;
  workshops: WorkshopView[];
  /** Own times or, for online events, those of the workshops. */
  times: { start: string; end: string } | undefined;
}

async function load(where: ReturnType<typeof and>, order: 'asc' | 'desc' = 'asc'): Promise<EventView[]> {
  const rows = await db
    .select({ event: events, location: locations })
    .from(events)
    .leftJoin(locations, eq(locations.id, events.locationId))
    .where(where);
  if (rows.length === 0) return [];
  // One subquery instead of a list of ids, because D1 allows only 100 values per statement.
  const ids = db.select({ id: events.id }).from(events).where(where);
  const [workshopRows, mentorRows] = await db.batch([
    db.select().from(workshops).where(inArray(workshops.eventId, ids)).orderBy(asc(workshops.startTime), asc(workshops.title)),
    db
      .select({
        workshopId: workshopMentors.workshopId,
        personId: workshopMentors.personId,
        name: sql<string>`coalesce(${workshopMentors.guestName}, ${people.displayName})`,
      })
      .from(workshopMentors)
      .innerJoin(workshops, eq(workshops.id, workshopMentors.workshopId))
      .leftJoin(people, eq(people.id, workshopMentors.personId))
      .where(inArray(workshops.eventId, ids))
      .orderBy(asc(workshopMentors.position)),
  ]);
  const views = rows.map(({ event, location }) => {
    const own = workshopRows
      .filter((w) => w.eventId === event.id)
      .map((w) => ({ ...w, mentors: mentorRows.filter((m) => m.workshopId === w.id).map(({ personId, name }) => ({ personId, name })) }));
    return { ...event, location, workshops: own, times: eventTimes(event, own) };
  });
  const direction = order === 'asc' ? 1 : -1;
  return views.sort(
    (a, b) =>
      direction * a.eventDate.localeCompare(b.eventDate) ||
      Number(a.isOnline) - Number(b.isOnline) ||
      (a.times?.start ?? '').localeCompare(b.times?.start ?? ''),
  );
}

/** Upcoming events including drafts, for signed-in mentors. */
export const listUpcoming = (now = viennaClock()) => load(gte(events.eventDate, now.date));

/** Events of the last twelve months, so that organizers can correct answers. */
export const listPast = (now = viennaClock()) =>
  load(and(lt(events.eventDate, now.date), gte(events.eventDate, addMonths(now.date, -12))), 'desc');

export async function getEvent(id: string): Promise<EventView> {
  const [event] = await load(eq(events.id, id));
  if (!event) throw new ApiError('not_found', 'Diesen Termin gibt es nicht mehr.');
  return event;
}

// ---------------------------------------------------------------------------------------------------------------------
// Public view

export type PublicWorkshop = Pick<
  WorkshopRow,
  'shortCode' | 'title' | 'startTime' | 'endTime' | 'mode' | 'targetAudience' | 'description' | 'prerequisites' | 'cancelled'
> & {
  mentors: string[];
  joinUrl: string | null;
  /** The link exists, but is not public yet. */
  joinLater: boolean;
};
export type PublicEvent = Pick<
  EventRow,
  'id' | 'eventDate' | 'title' | 'otherLocation' | 'isOnline' | 'signupUrl' | 'publicNote' | 'cancelReason'
> & {
  cancelled: boolean;
  times: EventView['times'];
  location: Pick<LocationRow, 'name' | 'detail' | 'address' | 'websiteUrl' | 'mapsUrl'> | null;
  workshops: PublicWorkshop[];
};

/** Everything that is not meant for the public stays behind here: drafts, internal notes, early join links. */
export function toPublic(event: EventView, now: WallTime = viennaClock()): PublicEvent {
  const { id, eventDate, title, otherLocation, isOnline, signupUrl, publicNote, times, location } = event;
  const cancelled = event.status === 'cancelled';
  return {
    id,
    eventDate,
    title,
    otherLocation,
    isOnline,
    signupUrl: cancelled ? null : signupUrl,
    publicNote,
    cancelReason: cancelled ? event.cancelReason : null,
    cancelled,
    times,
    location: location && {
      name: location.name,
      detail: location.detail,
      address: location.address,
      websiteUrl: location.websiteUrl,
      mapsUrl: location.mapsUrl,
    },
    workshops: event.workshops.map((w) => {
      const running = w.mode === 'online' && !w.cancelled && !cancelled;
      const joinPublic = running && isJoinLinkPublic(eventDate, w.startTime, now);
      return {
        shortCode: w.shortCode,
        title: w.title,
        startTime: w.startTime,
        endTime: w.endTime,
        mode: w.mode,
        targetAudience: w.targetAudience,
        description: w.description,
        prerequisites: w.prerequisites,
        cancelled: w.cancelled,
        mentors: w.mentors.map((m) => m.name),
        joinUrl: joinPublic ? w.joinUrl : null,
        joinLater: running && !joinPublic,
      };
    }),
  };
}

/** The only way to events for public pages and files. Meetings of the mentors do not exist here, also not when cancelled. */
async function loadPublic(where: ReturnType<typeof and>, now: WallTime): Promise<PublicEvent[]> {
  const rows = await load(and(where, gte(events.eventDate, now.date), ne(events.status, 'draft'), eq(events.mentorsOnly, false)));
  return rows.map((event) => toPublic(event, now));
}

export const listPublic = (now = viennaClock()) => loadPublic(undefined, now);

/** The event that families can come to next. Nobody can come to one that is cancelled or over. */
export const nextEvent = (list: PublicEvent[], now = viennaClock()) =>
  list.find((event) => !event.cancelled && !isOver(event.eventDate, event.times, now));

/** One event for its public calendar file. Drafts, cancelled and past events and meetings of the mentors have none. */
export async function getPublicEvent(id: string, now = viennaClock()): Promise<PublicEvent | undefined> {
  const [event] = await loadPublic(and(eq(events.id, id), eq(events.status, 'published')), now);
  return event;
}

// ---------------------------------------------------------------------------------------------------------------------
// Changes by organizers

async function requireActiveLocation(locationId: string | null) {
  if (!locationId) return;
  const [location] = await db.select({ id: locations.id }).from(locations).where(eq(locations.id, locationId));
  if (!location) throw new ApiError('invalid', 'Diesen Ort gibt es nicht.', { locationId: 'Diesen Ort gibt es nicht.' });
}

function columns(input: Omit<UpdateEvent, 'eventDate' | 'rev'>) {
  return {
    startTime: input.startTime,
    endTime: input.endTime,
    title: input.title,
    locationId: input.locationId,
    otherLocation: input.otherLocation,
    isOnline: input.isOnline,
    status: input.status,
    mentorsOnly: input.mentorsOnly,
    signup: input.signupUrl ? ('external' as const) : ('not_needed' as const),
    signupUrl: input.signupUrl,
    publicNote: input.publicNote,
    // Publishing again clears the reason.
    cancelReason: input.status === 'cancelled' ? input.cancelReason : null,
    internalNote: input.internalNote,
  };
}

type Batch = Parameters<typeof db.batch>[0];
/** One statement per row, because D1 allows only 100 values per statement. A batch is one transaction. */
const runBatch = (statements: Batch[number][]) => db.batch(statements as unknown as Batch);

export async function createEvents(input: CreateEvents, personId: string) {
  await requireActiveLocation(input.locationId);
  const now = nowIso();
  const rows = input.dates
    .toSorted()
    .map((eventDate) => ({ ...columns(input), id: newId(), eventDate, rev: newId(), createdAt: now, updatedAt: now, updatedBy: personId }));
  await runBatch(rows.map((row) => db.insert(events).values(row)));
  return { ids: rows.map((row) => row.id) };
}

/** Explains a refused save: either the row is gone, or somebody else saved first. */
export async function conflict(table: typeof events | typeof workshops, id: string): Promise<ApiError> {
  const [row] = await db
    .select({ name: people.displayName })
    .from(table)
    .leftJoin(people, eq(people.id, table.updatedBy))
    .where(eq(table.id, id));
  if (!row) return new ApiError('not_found', 'Dieser Eintrag wurde inzwischen gelöscht.');
  return new ApiError(
    'conflict',
    `${row.name ?? 'Jemand anderer'} hat inzwischen etwas geändert. Lade die Seite neu und trage deine Änderung noch einmal ein.`,
  );
}

export async function updateEvent(id: string, input: UpdateEvent, personId: string) {
  const before = await getEvent(id);
  if (input.locationId !== before.locationId) await requireActiveLocation(input.locationId);
  if (input.isOnline && before.workshops.some((w) => w.mode === 'in_person')) {
    throw new ApiError('invalid', 'Dieser Termin hat Workshops vor Ort. Stelle sie zuerst auf online um.', {
      isOnline: 'Es gibt noch Workshops vor Ort.',
    });
  }
  const rev = newId();
  const changed = await db
    .update(events)
    .set({ ...columns(input), eventDate: input.eventDate, rev, updatedAt: nowIso(), updatedBy: personId })
    .where(and(eq(events.id, id), eq(events.rev, input.rev)))
    .returning({ id: events.id });
  if (changed.length === 0) throw await conflict(events, id);

  const after = await getEvent(id);
  const moved =
    before.eventDate !== after.eventDate ||
    before.locationId !== after.locationId ||
    before.otherLocation !== after.otherLocation ||
    before.isOnline !== after.isOnline ||
    JSON.stringify(before.times) !== JSON.stringify(after.times);
  // Answers stay valid when an event is moved. The form lists whom to ask.
  const affected = moved || (before.status !== 'cancelled' && after.status === 'cancelled') ? await listComing(id) : [];
  return { rev, moved, affected };
}

/** Something that people can still see as taking place must be cancelled first, so that somebody thinks of telling them. */
export async function deleteEvent(id: string, rev: string) {
  const event = await getEvent(id);
  if (event.status === 'published')
    throw new ApiError('conflict', 'Dieser Termin ist veröffentlicht. Sage ihn zuerst ab, dann kannst du ihn löschen.');
  const deleted = await db
    .delete(events)
    .where(and(eq(events.id, id), eq(events.rev, rev), ne(events.status, 'published')))
    .returning({ id: events.id });
  if (deleted.length === 0) throw await conflict(events, id);
}

/** Copies an event with its workshops to other dates. Answers, cancellations and the import id are not copied. */
export async function duplicateEvent(id: string, dates: string[], publish: boolean, personId: string) {
  const source = await getEvent(id);
  if (publish && !source.mentorsOnly && !placeName(source))
    throw new ApiError('invalid', 'Der Termin hat noch keinen Ort und kann nur als Entwurf kopiert werden.');
  const now = nowIso();
  const stamp = () => ({ id: newId(), rev: newId(), createdAt: now, updatedAt: now, updatedBy: personId });
  const { location: _location, workshops: sourceWorkshops, times: _times, ...row } = source;
  const statements: Batch[number][] = [];
  const ids: string[] = [];
  for (const eventDate of dates.toSorted()) {
    const event = {
      ...row,
      ...stamp(),
      eventDate,
      status: publish ? ('published' as const) : ('draft' as const),
      cancelReason: null,
      legacyId: null,
    };
    ids.push(event.id);
    statements.push(db.insert(events).values(event));
    for (const { mentors, ...workshop } of sourceWorkshops) {
      const copy = { ...workshop, ...stamp(), eventId: event.id, cancelled: false };
      statements.push(db.insert(workshops).values(copy));
      for (const [position, mentor] of mentors.entries()) {
        statements.push(
          db
            .insert(workshopMentors)
            .values({ workshopId: copy.id, position, personId: mentor.personId, guestName: mentor.personId ? null : mentor.name }),
        );
      }
    }
  }
  await runBatch(statements);
  return { ids };
}

// ---------------------------------------------------------------------------------------------------------------------
// Answers

export interface Answer {
  personId: string;
  name: string;
  fullName: string | null;
  status: RegistrationRow['status'];
  comment: string | null;
}

/** Answers to the given events. Comments are for organizers and for the person who wrote them. */
export async function listAnswers(eventIds: string[], viewer: { id: string; role: string }): Promise<Map<string, Answer[]>> {
  const wanted = new Set(eventIds);
  const rows = await db
    .select({
      eventId: registrations.eventId,
      personId: people.id,
      name: people.displayName,
      fullName: people.fullName,
      status: registrations.status,
      comment: registrations.comment,
    })
    .from(registrations)
    .innerJoin(people, eq(people.id, registrations.personId))
    .innerJoin(events, eq(events.id, registrations.eventId))
    .where(
      eventIds.length === 1 && eventIds[0]
        ? eq(registrations.eventId, eventIds[0])
        : gte(events.eventDate, addMonths(viennaClock().date, -12)),
    )
    .orderBy(desc(sql`${registrations.status} = 'yes'`), asc(sql`${people.displayName} COLLATE NOCASE`));
  const visible = rows
    .filter((row) => wanted.has(row.eventId))
    .map((row) => ({ ...row, comment: viewer.role === 'organizer' || row.personId === viewer.id ? row.comment : null }));
  return Map.groupBy(visible, (row) => row.eventId);
}

/** Everybody who answered yes or maybe: the people to ask when an event moves or is cancelled. */
async function listComing(eventId: string) {
  return db
    .select({ name: sql<string>`coalesce(${people.fullName}, ${people.displayName})`, status: registrations.status })
    .from(registrations)
    .innerJoin(people, eq(people.id, registrations.personId))
    .where(and(eq(registrations.eventId, eventId), ne(registrations.status, 'no')))
    .orderBy(desc(registrations.status), asc(people.displayName));
}

async function saveAnswer(eventId: string, personId: string, input: RegistrationInput, updatedBy: string) {
  const values = { status: input.status, comment: input.comment, updatedAt: nowIso(), updatedBy };
  await db
    .insert(registrations)
    .values({ eventId, personId, ...values })
    .onConflictDoUpdate({ target: [registrations.eventId, registrations.personId], set: values });
}

export async function answer(eventId: string, person: { id: string }, input: RegistrationInput, now = viennaClock()) {
  const event = await getEvent(eventId);
  if (event.status === 'cancelled') throw new ApiError('conflict', 'Dieser Termin ist abgesagt.');
  if (event.status === 'draft') throw new ApiError('conflict', 'Dieser Termin ist noch ein Entwurf.');
  if (!isAnswerOpen(event, event.workshops, now))
    throw new ApiError('conflict', 'Der Termin hat schon begonnen. Bitte wende dich an die Organisation, wenn sich etwas geändert hat.');
  await saveAnswer(eventId, person.id, input, person.id);
}

/** Organizers can enter and correct answers at any time, for example after a phone call. */
export async function answerFor(eventId: string, personId: string, input: RegistrationInput, organizerId: string) {
  await getEvent(eventId);
  const [person] = await db.select({ id: people.id }).from(people).where(eq(people.id, personId));
  if (!person) throw new ApiError('not_found', 'Diese Person gibt es nicht mehr.');
  await saveAnswer(eventId, personId, input, organizerId);
}
