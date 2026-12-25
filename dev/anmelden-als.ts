// Only for local work, see integrations/dev-sign-in.ts. Signs in as one of the people in the local database.
import type { APIRoute } from 'astro';
import { and, eq, isNotNull } from 'drizzle-orm';
import { env, IS_LOCAL } from '../src/lib/config';
import { db, schema } from '../src/lib/db';

const { people, session } = schema;
const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export const GET: APIRoute = async () => {
  if (!IS_LOCAL) return new Response(null, { status: 404 });
  const rows = await db
    .select()
    .from(people)
    .where(and(isNotNull(people.userId), eq(people.active, true)));
  const buttons = rows
    .map(
      (p) =>
        `<p><button name="id" value="${escapeHtml(p.id)}">${escapeHtml(p.fullName ?? p.displayName)} (${p.role === 'organizer' ? 'Organisation' : 'Mentor'})</button></p>`,
    )
    .join('');
  return new Response(
    `<!doctype html><html lang="de"><meta name="viewport" content="width=device-width"><title>Anmelden als</title><style>body{font:18px sans-serif;margin:2rem auto;max-width:30rem;padding:0 1rem}button{font:inherit;padding:.75rem;width:100%}</style><h1>Anmelden als …</h1><p>Diese Seite gibt es nur auf Entwicklungsrechnern.</p><form method="post">${buttons}</form></html>`,
    { headers: { 'content-type': 'text/html; charset=utf-8' } },
  );
};

export const POST: APIRoute = async ({ request }) => {
  if (!IS_LOCAL) return new Response(null, { status: 404 });
  const id = String((await request.formData()).get('id'));
  const [person] = await db.select().from(people).where(eq(people.id, id));
  if (!person?.userId) return new Response('Diese Person hat keinen Login.', { status: 404 });
  const token = crypto.randomUUID();
  const now = new Date();
  await db.insert(session).values({
    id: crypto.randomUUID(),
    token,
    userId: person.userId,
    expiresAt: new Date(now.getTime() + 30 * 86_400_000),
    createdAt: now,
    updatedAt: now,
  });
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(env.BETTER_AUTH_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(token)))));
  const cookie = `better-auth.session_token=${encodeURIComponent(`${token}.${signature}`)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`;
  return new Response(null, { status: 303, headers: { location: '/mentoren-bereich', 'set-cookie': cookie } });
};
