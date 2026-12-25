import { endpoint } from '../../../../lib/api';
import { deletePerson, updatePerson } from '../../../../lib/people';
import { deletePersonSchema, updatePersonSchema } from '../../../../lib/validation';

export const prerender = false;
export const PATCH = endpoint({ role: 'organizer', schema: updatePersonSchema }, ({ input, params }) =>
  updatePerson(params['id'] ?? '', input),
);
export const DELETE = endpoint({ role: 'organizer', schema: deletePersonSchema }, ({ input, params }) =>
  deletePerson(params['id'] ?? '', input.keepName),
);
