import type { APIRoute } from 'astro';
import { errorResponse } from '../../../lib/api';
import { calendarResponse } from '../../../lib/calendar';
import { PUBLIC_URL } from '../../../lib/config';
import { getPublicEvent } from '../../../lib/events';

export const prerender = false;

/** The same file as in the mentor area, but without a sign-in and only for what the public page shows. */
export const GET: APIRoute = async ({ params }) => {
  try {
    const event = await getPublicEvent(params['id'] ?? '');
    if (event) return calendarResponse(event, `${PUBLIC_URL}/termine/`);
    // Cancelled since the page was opened: the list says so and shows the reason.
    return new Response(null, { status: 302, headers: { location: '/termine/' } });
  } catch (error) {
    return errorResponse(error);
  }
};
