import { endpoint } from '../../../../lib/api';
import { duplicateEvent } from '../../../../lib/events';
import { duplicateSchema } from '../../../../lib/validation';

export const prerender = false;
export const POST = endpoint({ role: 'organizer', schema: duplicateSchema }, ({ input, person, params }) =>
  duplicateEvent(params['id'] ?? '', input.dates, input.publish, person.id),
);
