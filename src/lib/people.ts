import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { MENTOR_URL } from './config';
import { db, newId, nowIso, schema } from './db';
import { ApiError } from './errors';
import type { Person } from './schema';

const { people, invitations, user, workshopMentors } = schema;
const INVITATION_DAYS = 14;

/**
 * True if the person may lose the organizer role, access or login: somebody else must remain who can organize AND can
 * sign in. The check is part of each statement, so two changes at the same time cannot both pass.
 */
const isDispensable = (id: string) => sql`(
  NOT EXISTS (SELECT 1 FROM people p WHERE p.id = ${id} AND p.role = 'organizer' AND p.active = 1 AND p.user_id IS NOT NULL)
  OR EXISTS (SELECT 1 FROM people p WHERE p.id <> ${id} AND p.role = 'organizer' AND p.active = 1 AND p.user_id IS NOT NULL)
)`;

const lastOrganizer = () =>
  new ApiError('conflict', 'Das ist die letzte Person mit Login, die organisieren darf. Gib zuerst jemand anderem diese Rolle.');

async function findPerson(id: string): Promise<Person> {
  const [person] = await db.select().from(people).where(eq(people.id, id));
  if (!person) throw new ApiError('not_found', 'Diese Person gibt es nicht mehr.');
  return person;
}

export async function listPeople() {
  const rows = await db
    .select({
      id: people.id,
      displayName: people.displayName,
      fullName: people.fullName,
      role: people.role,
      active: people.active,
      deactivatedAt: people.deactivatedAt,
      hasLogin: sql<number>`${people.userId} IS NOT NULL`.mapWith(Boolean),
      providers: sql<string | null>`(SELECT group_concat(provider_id) FROM account WHERE account.user_id = ${people.userId})`,
      invitationId: invitations.id,
      invitationExpiresAt: invitations.expiresAt,
    })
    .from(people)
    .leftJoin(invitations, and(eq(invitations.personId, people.id), isNull(invitations.acceptedAt), isNull(invitations.revokedAt)))
    .orderBy(sql`${people.active} DESC`, sql`${people.displayName} COLLATE NOCASE`);
  return rows;
}
export type PersonListItem = Awaited<ReturnType<typeof listPeople>>[number];

/** Names for the workshop form and for answers entered by an organizer. */
export const listActivePeople = () =>
  db
    .select({ id: people.id, displayName: people.displayName, fullName: people.fullName })
    .from(people)
    .where(eq(people.active, true))
    .orderBy(asc(sql`${people.displayName} COLLATE NOCASE`));

export async function createPerson(input: { displayName: string; fullName: string | null; role: Person['role'] }) {
  const id = newId();
  const now = nowIso();
  await db.insert(people).values({ id, ...input, createdAt: now, updatedAt: now });
  return { id };
}

export async function updatePerson(
  id: string,
  input: {
    displayName?: string | undefined;
    fullName?: string | null | undefined;
    role?: Person['role'] | undefined;
    active?: boolean | undefined;
  },
) {
  const person = await findPerson(id);
  const now = nowIso();
  const losesPower = input.role === 'mentor' || input.active === false;
  const deactivatedAt = input.active === undefined || input.active === person.active ? undefined : input.active ? null : now;
  const changed = await db
    .update(people)
    .set({
      displayName: input.displayName,
      fullName: input.fullName,
      role: input.role,
      active: input.active,
      deactivatedAt,
      updatedAt: now,
    })
    .where(and(eq(people.id, id), losesPower ? isDispensable(id) : undefined))
    .returning({ id: people.id });
  if (changed.length === 0) throw lastOrganizer();
}

export async function resetLogin(id: string) {
  const person = await findPerson(id);
  if (!person.userId) throw new ApiError('conflict', 'Diese Person hat keinen Login.');
  // Sessions and accounts disappear with the login. The person stays, with user_id empty.
  const deleted = await db
    .delete(user)
    .where(and(eq(user.id, person.userId), isDispensable(id)))
    .returning({ id: user.id });
  if (deleted.length === 0) throw lastOrganizer();
}

/** Deletes the person and the login together. Only one of them would lock the login out for good. */
export async function deletePerson(id: string, keepName: boolean) {
  const person = await findPerson(id);
  const mentions = and(eq(workshopMentors.personId, id), isDispensable(id));
  const [, , deleted] = await db.batch([
    keepName
      ? db.update(workshopMentors).set({ personId: null, guestName: person.displayName }).where(mentions)
      : db.delete(workshopMentors).where(mentions),
    db.delete(user).where(sql`${user.id} = (SELECT user_id FROM people WHERE id = ${id}) AND ${isDispensable(id)}`),
    db
      .delete(people)
      .where(and(eq(people.id, id), isDispensable(id)))
      .returning({ id: people.id }),
  ]);
  if (deleted.length === 0) throw lastOrganizer();
}

// ---------------------------------------------------------------------------------------------------------------------
// Invitations

export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return new Uint8Array(digest).toHex();
}

/** Creates a link and revokes the older one. The link is returned once; the database keeps only a hash. */
export async function createInvitation(personId: string, createdBy: string) {
  const person = await findPerson(personId);
  if (!person.active) throw new ApiError('conflict', 'Diese Person ist deaktiviert. Aktiviere sie zuerst wieder.');
  const token = crypto.getRandomValues(new Uint8Array(32)).toBase64({ alphabet: 'base64url', omitPadding: true });
  const id = newId();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + INVITATION_DAYS * 86_400_000).toISOString();
  const [, created] = await db.batch([
    db
      .update(invitations)
      .set({ revokedAt: now.toISOString() })
      .where(and(eq(invitations.personId, personId), isNull(invitations.acceptedAt), isNull(invitations.revokedAt))),
    db
      .insert(invitations)
      .select(
        sql`SELECT ${id}, ${await hashToken(token)}, ${personId}, ${createdBy}, ${now.toISOString()}, ${expiresAt}, NULL, NULL
          WHERE EXISTS (SELECT 1 FROM people WHERE id = ${personId} AND user_id IS NULL)`,
      )
      .returning({ id: invitations.id }),
  ]);
  if (created.length === 0)
    throw new ApiError('conflict', 'Diese Person hat schon einen Login. Setze ihn zuerst zurück, wenn sie einen neuen braucht.');
  // The part after # never reaches a server log.
  return { id, url: `${MENTOR_URL}/einladung#${token}`, expiresAt };
}

export async function revokeInvitation(id: string) {
  const revoked = await db
    .update(invitations)
    .set({ revokedAt: nowIso() })
    .where(and(eq(invitations.id, id), isNull(invitations.acceptedAt), isNull(invitations.revokedAt)))
    .returning({ id: invitations.id });
  if (revoked.length === 0) throw new ApiError('not_found', 'Diese Einladung ist nicht mehr offen.');
}

const isOpen = (hash: string, now: string) =>
  sql`token_hash = ${hash} AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > ${now}`;

export async function hasOpenInvitation(token: string): Promise<boolean> {
  const rows = await db
    .select({ id: invitations.id })
    .from(invitations)
    .where(isOpen(await hashToken(token), nowIso()));
  return rows.length > 0;
}

/** Uses up the invitation and connects the login with the invited person, both or nothing. */
export async function acceptInvitation(token: string, userId: string): Promise<boolean> {
  const now = nowIso();
  const open = isOpen(await hashToken(token), now);
  const [, accepted] = await db.batch([
    db
      .update(people)
      .set({ userId, updatedAt: now })
      .where(and(isNull(people.userId), sql`${people.id} = (SELECT person_id FROM invitations WHERE ${open})`)),
    db
      .update(invitations)
      .set({ acceptedAt: now })
      .where(and(open, sql`person_id IN (SELECT id FROM people WHERE user_id = ${userId})`))
      .returning({ id: invitations.id }),
  ]);
  return accepted.length > 0;
}
