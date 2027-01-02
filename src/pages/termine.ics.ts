import type { APIRoute } from 'astro';
import { errorResponse } from '../lib/api';
import { feedResponse } from '../lib/calendar';
import { PUBLIC_URL } from '../lib/config';
import { listPublic } from '../lib/events';

export const prerender = false;

/** What /termine/ shows, for calendar apps and for the websites of partners. Cancelled events stay in it until they are over. */
export const GET: APIRoute = async () => {
  try {
    return feedResponse(await listPublic(), `${PUBLIC_URL}/termine/`);
  } catch (error) {
    // Calendar apps keep their copy when they get an error.
    return errorResponse(error);
  }
};
