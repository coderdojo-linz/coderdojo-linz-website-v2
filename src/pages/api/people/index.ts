import { endpoint } from '../../../lib/api';
import { createPerson } from '../../../lib/people';
import { createPersonSchema } from '../../../lib/validation';

export const prerender = false;
export const POST = endpoint({ role: 'organizer', schema: createPersonSchema }, ({ input }) => createPerson(input));
