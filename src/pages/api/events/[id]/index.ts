import { endpoint } from '../../../../lib/api';
import { deleteEvent, updateEvent } from '../../../../lib/events';
import { revSchema, updateEventSchema } from '../../../../lib/validation';

export const prerender = false;
export const PUT = endpoint({ role: 'organizer', schema: updateEventSchema }, ({ input, person, params }) =>
  updateEvent(params['id'] ?? '', input, person.id),
);
export const DELETE = endpoint({ role: 'organizer', schema: revSchema }, ({ input, params }) => deleteEvent(params['id'] ?? '', input.rev));
