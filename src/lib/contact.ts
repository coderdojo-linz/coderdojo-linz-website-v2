import { sql } from 'drizzle-orm';
import { CONTACT_MAIL, env } from './config';
import { db, newId, schema } from './db';
import { ApiError } from './errors';
import { CONTACT_EMAIL } from './site';

const { rateLimit } = schema;
const HOUR = 3_600_000;
const MAX_PER_HOUR = 5;

/** Counts messages per sender. The address is stored only as a keyed hash and deleted by the daily clean-up. */
export async function limitContact(ip: string, now = Date.now()) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(env.BETTER_AUTH_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const hash = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(ip))).toHex().slice(0, 32);
  const [row] = await db
    .insert(rateLimit)
    .values({ id: newId(), key: `kontakt|${hash}`, count: 1, lastRequest: now })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`CASE WHEN ${rateLimit.lastRequest} < ${now - HOUR} THEN 1 ELSE ${rateLimit.count} + 1 END`,
        lastRequest: sql`CASE WHEN ${rateLimit.lastRequest} < ${now - HOUR} THEN ${now} ELSE ${rateLimit.lastRequest} END`,
      },
    })
    .returning({ count: rateLimit.count });
  if (row && row.count > MAX_PER_HOUR)
    throw new ApiError(
      'too_many',
      'Du hast schon mehrere Nachrichten geschickt. Bitte versuche es in einer Stunde noch einmal oder schreib uns eine E-Mail.',
    );
}

export interface ContactMessage {
  email: string;
  nachricht: string;
  thema?: string | undefined;
}

/** One confirmed club address receives the messages. The visitor is the reply address, never the sender. */
export async function sendContact(message: ContactMessage) {
  if (!CONTACT_MAIL) throw new ApiError('not_found', 'Das Kontaktformular ist hier ausgeschaltet. Bitte schreib uns eine E-Mail.');
  await CONTACT_MAIL.send({
    from: { email: 'formular@web.linz.coderdojo.net', name: 'CoderDojo Linz Website' },
    to: CONTACT_EMAIL,
    replyTo: message.email,
    subject: `Kontaktformular: ${message.thema || 'Startseite'}`,
    text: `${message.nachricht}\n\nAntwort an: ${message.email}`,
  });
}
