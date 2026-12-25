import { endpoint } from '../../../lib/api';
import { createEvents } from '../../../lib/events';
import { createEventsSchema } from '../../../lib/validation';

export const prerender = false;
export const POST = endpoint({ role: 'organizer', schema: createEventsSchema }, ({ input, person }) => createEvents(input, person.id));
