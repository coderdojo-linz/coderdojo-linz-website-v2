import { and, eq, sql } from 'drizzle-orm';
import { db, newId, nowIso, schema } from './db';
import { ApiError, isUniqueError } from './errors';
import { conflict, getEvent } from './events';
import type { CreateWorkshop, UpdateWorkshop } from './validation';

const { workshops, workshopMentors } = schema;

async function checkEvent(eventId: string, mode: CreateWorkshop['mode']) {
  const event = await getEvent(eventId);
  if (event.isOnline && mode === 'in_person')
    throw new ApiError('invalid', 'Ein Online-Termin hat keine Workshops vor Ort.', { mode: 'Dieser Termin findet online statt.' });
}

const sameCode = () =>
  new ApiError('conflict', 'Dieses Kürzel gibt es bei diesem Termin schon.', {
    shortCode: 'Dieses Kürzel gibt es bei diesem Termin schon.',
  });

function explain(error: unknown): never {
  if (isUniqueError(error, 'workshops.')) throw sameCode();
  for (let e = error; e instanceof Error; e = e.cause) {
    if (e.message.includes('FOREIGN KEY'))
      throw new ApiError('conflict', 'Eine der ausgewählten Personen gibt es nicht mehr. Lade die Seite neu.');
  }
  throw error;
}

export async function createWorkshop(eventId: string, { mentors, ...input }: CreateWorkshop, personId: string) {
  await checkEvent(eventId, input.mode);
  const id = newId();
  const rev = newId();
  const now = nowIso();
  await db
    .batch([
      db.insert(workshops).values({ ...input, id, eventId, rev, createdAt: now, updatedAt: now, updatedBy: personId }),
      ...mentors.map((mentor, position) => db.insert(workshopMentors).values({ workshopId: id, position, ...mentor })),
    ])
    .catch(explain);
  return { id, rev };
}

export async function updateWorkshop(id: string, { mentors, rev, ...input }: UpdateWorkshop, personId: string) {
  const [current] = await db.select({ eventId: workshops.eventId }).from(workshops).where(eq(workshops.id, id));
  if (!current) throw new ApiError('not_found', 'Diesen Workshop gibt es nicht mehr.');
  await checkEvent(current.eventId, input.mode);
  const next = newId();
  // An UPDATE that matches no row does not undo the batch. So the other statements also ask for the new version, which
  // exists only if this save won. That is why versions are random and not a counter.
  const saved = sql`EXISTS (SELECT 1 FROM workshops WHERE id = ${id} AND rev = ${next})`;
  const [changed] = await db
    .batch([
      db
        .update(workshops)
        .set({ ...input, rev: next, updatedAt: nowIso(), updatedBy: personId })
        .where(and(eq(workshops.id, id), eq(workshops.rev, rev)))
        .returning({ id: workshops.id }),
      db.delete(workshopMentors).where(and(eq(workshopMentors.workshopId, id), saved)),
      ...mentors.map((mentor, position) =>
        db.insert(workshopMentors).select(sql`SELECT ${id}, ${position}, ${mentor.personId}, ${mentor.guestName} WHERE ${saved}`),
      ),
    ])
    .catch(explain);
  if (changed.length === 0) throw await conflict(workshops, id);
  return { rev: next };
}

export async function deleteWorkshop(id: string, rev: string) {
  const deleted = await db
    .delete(workshops)
    .where(and(eq(workshops.id, id), eq(workshops.rev, rev)))
    .returning({ id: workshops.id });
  if (deleted.length === 0) throw await conflict(workshops, id);
}
