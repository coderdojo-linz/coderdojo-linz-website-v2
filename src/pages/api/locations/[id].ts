import { endpoint } from '../../../lib/api';
import { updateLocation } from '../../../lib/locations';
import { locationSchema } from '../../../lib/validation';

export const prerender = false;
export const PUT = endpoint({ role: 'organizer', schema: locationSchema }, ({ input, params }) =>
  updateLocation(params['id'] ?? '', input),
);
