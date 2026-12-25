import { endpoint } from '../../../lib/api';
import { revSchema, updateWorkshopSchema } from '../../../lib/validation';
import { deleteWorkshop, updateWorkshop } from '../../../lib/workshops';

export const prerender = false;
export const PUT = endpoint({ role: 'organizer', schema: updateWorkshopSchema }, ({ input, person, params }) =>
  updateWorkshop(params['id'] ?? '', input, person.id),
);
export const DELETE = endpoint({ role: 'organizer', schema: revSchema }, ({ input, params }) =>
  deleteWorkshop(params['id'] ?? '', input.rev),
);
