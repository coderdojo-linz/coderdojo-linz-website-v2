import { endpoint } from '../../../lib/api';
import { createLocation } from '../../../lib/locations';
import { locationSchema } from '../../../lib/validation';

export const prerender = false;
export const POST = endpoint({ role: 'organizer', schema: locationSchema }, ({ input }) => createLocation(input));
