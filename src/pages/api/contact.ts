import type { APIRoute } from 'astro';
import { errorResponse } from '../../lib/api';
import { env } from '../../lib/config';
import { limitContact, sendContact } from '../../lib/contact';
import { ApiError } from '../../lib/errors';
import { checkTurnstile } from '../../lib/turnstile';
import { contactSchema, fieldErrors } from '../../lib/validation';

export const prerender = false;

/** The form is part of static pages, and those do not know the settings of the Worker. */
export const GET: APIRoute = () => Response.json({ siteKey: env.TURNSTILE_SITE_KEY });

/** The only endpoint that changes something without sign-in. */
export const POST: APIRoute = async ({ request, url, clientAddress }) => {
  const done = () => Response.json({ message: 'Danke für deine Nachricht! Wir melden uns so bald wie möglich bei dir.' });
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
    // Before the limit, so that a failed check does not use up one of the visitor's messages.
    await checkTurnstile(parsed.data['cf-turnstile-response']);
    await limitContact(request.headers.get('cf-connecting-ip') ?? clientAddress);
    await sendContact(parsed.data);
    return done();
  } catch (error) {
    return errorResponse(error);
  }
};
