import { and, isNotNull, lt, or, sql } from 'drizzle-orm';
import { db, schema } from './db';
import { addMonths, viennaClock } from './time';

const { invitations, rateLimit, registrations, session, verification } = schema;
const DAY = 86_400_000;

/** Runs once a day, see cloudflare.config.ts. Answers are kept for 12 months after the event. */
export async function cleanUp(now = new Date()) {
  const oldest = addMonths(viennaClock(now).date, -12);
  const monthAgo = new Date(now.getTime() - 30 * DAY).toISOString();
  await db.batch([
    db.delete(registrations).where(sql`${registrations.eventId} IN (SELECT id FROM events WHERE event_date < ${oldest})`),
    db.delete(session).where(lt(session.expiresAt, now)),
    db.delete(verification).where(lt(verification.expiresAt, now)),
    db.delete(rateLimit).where(lt(rateLimit.lastRequest, now.getTime() - DAY)),
    // Used and expired links stay visible for a month, so that organizers can see what happened to them.
    db
      .delete(invitations)
      .where(or(lt(invitations.expiresAt, monthAgo), and(isNotNull(invitations.revokedAt), lt(invitations.revokedAt, monthAgo)))),
  ]);
}
