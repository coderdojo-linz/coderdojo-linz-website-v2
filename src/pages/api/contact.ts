import type { APIRoute } from 'astro';
import { errorResponse } from '../../lib/api';
import { limitContact, sendContact } from '../../lib/contact';
import { ApiError } from '../../lib/errors';
import { contactSchema, fieldErrors } from '../../lib/validation';

export const prerender = false;

/** The only endpoint without sign-in. It also works as a plain HTML form, without JavaScript. */
export const POST: APIRoute = async ({ request, url, clientAddress }) => {
  const wantsJson = request.headers.get('accept')?.includes('application/json');
  const done = () =>
    wantsJson
      ? Response.json({ message: 'Danke für deine Nachricht! Wir melden uns so bald wie möglich bei dir.' })
      : new Response(null, { status: 303, headers: { location: '/kontakt/gesendet/' } });
  try {
    if (request.headers.get('origin') !== url.origin) throw new ApiError('forbidden', 'Diese Anfrage kommt nicht von unserer Website.');
    const form = await request.formData().catch(() => new FormData());
    const parsed = contactSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) {
      const fields = fieldErrors(parsed.error);
      throw new ApiError('invalid', Object.values(fields)[0] ?? 'Bitte fülle alle Felder aus.', fields);
    }
    // People do not see this field. Whoever fills it in is told that everything went well.
    if (parsed.data.website) return done();
    await limitContact(request.headers.get('cf-connecting-ip') ?? clientAddress);
    await sendContact(parsed.data);
    return done();
  } catch (error) {
    const response = errorResponse(error);
    if (wantsJson) return response;
    const { error: details } = (await response.json()) as { error: { message: string } };
    return new Response(`${details.message}\n\nMit "Zurück" kommst du wieder zum Formular.`, {
      status: response.status,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }
};
