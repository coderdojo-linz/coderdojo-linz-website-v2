import type { APIRoute } from 'astro';
import { errorResponse } from '../../../lib/api';
import { calendarResponse } from '../../../lib/calendar';
import { MENTOR_URL } from '../../../lib/config';
import { ApiError } from '../../../lib/errors';
import { getEvent } from '../../../lib/events';

export const prerender = false;

/** A link opens this file, so it is a page and not an endpoint of /api. The middleware lets only signed-in people in. */
export const GET: APIRoute = async ({ params }) => {
  try {
    const event = await getEvent(params['id'] ?? '');
    if (event.status !== 'published') throw new ApiError('not_found', 'Für diesen Termin gibt es keinen Kalendereintrag.');
    return calendarResponse(event, `${MENTOR_URL}/mentoren-bereich`);
  } catch (error) {
    return errorResponse(error);
  }
};
