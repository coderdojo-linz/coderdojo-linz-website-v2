import type { MiddlewareHandler } from 'astro';

const MENTOR_PAGES = /^\/(anmelden|einladung|mentoren-bereich)(\/|$)/;
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  // Sign-in forms continue at the providers.
  "form-action 'self' https://login.microsoftonline.com https://accounts.google.com https://github.com",
  "frame-ancestors 'none'",
].join('; ');

/** Rules for everything the Worker renders. Static files get theirs from public/_headers. */
export const onRequest: MiddlewareHandler = async (context, next) => {
  if (context.isPrerendered) return next();
  // Loaded here, because static pages are rendered in Node, where the Worker's settings do not exist.
  const { isMentorHost, MENTOR_URL } = await import('./lib/config');
  const { pathname, search } = context.url;
  const isMentorPage = MENTOR_PAGES.test(pathname);
  const response = await answer();
  const { headers } = response;
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  // Nothing the Worker renders may be stored by a cache, redirects included.
  headers.set('Cache-Control', 'private, no-store');
  // The same rule for static files is in public/_headers.
  if (isMentorPage || context.url.hostname.endsWith('.workers.dev')) headers.set('X-Robots-Tag', 'noindex');
  if (isMentorPage) {
    // The development server needs inline scripts.
    if (!import.meta.env.DEV) headers.set('Content-Security-Policy', CONTENT_SECURITY_POLICY);
  }
  return response;

  async function answer(): Promise<Response> {
    if (!isMentorHost(context.url)) {
      if (isMentorPage) return redirect(`${MENTOR_URL}${pathname}${search}`);
      if (pathname.startsWith('/api/') && !/^\/api\/contact\/?$/.test(pathname))
        return Response.json({ error: { code: 'not_found', message: 'Diese Adresse gibt es hier nicht.' } }, { status: 404 });
    }
    if (/^\/mentoren-bereich(\/|$)/.test(pathname)) {
      const { currentPerson } = await import('./lib/auth');
      const person = await currentPerson(context.request.headers);
      if (!person) return redirect('/anmelden');
      const organizersOnly = /^\/mentoren-bereich\/(termine|team|orte)(\/|$)/.test(pathname);
      if (organizersOnly && person.role !== 'organizer') return redirect('/mentoren-bereich');
      context.locals.person = person;
    }
    const response = await next();
    // Responses of other handlers can have immutable headers.
    return new Response(response.body, response);
  }
};

const redirect = (location: string) => new Response(null, { status: 302, headers: { location } });
