import { env } from 'cloudflare:workers';

export { env, waitUntil } from 'cloudflare:workers';

/** Missing before the launch, see BEFORE_LAUNCH in src/lib/site.ts. */
export const CONTACT_MAIL = (env as { CONTACT_MAIL?: SendEmail }).CONTACT_MAIL;
export const PUBLIC_URL = env.SITE_URL;
export const MENTOR_URL = env.BETTER_AUTH_URL;
/** On a developer's machine one address serves both parts, whatever port or host name is used. */
export const IS_LOCAL = new URL(MENTOR_URL).hostname === 'localhost';

/** Does this request belong to the mentor address? */
export const isMentorHost = (url: URL) => IS_LOCAL || url.origin === MENTOR_URL;

/** Writes are accepted only from our own pages. The tutorials' address is a foreign one here. */
export function isOwnOrigin(request: Request, url: URL): boolean {
  const origin = request.headers.get('origin');
  return origin !== null && origin === (IS_LOCAL ? url.origin : MENTOR_URL);
}
