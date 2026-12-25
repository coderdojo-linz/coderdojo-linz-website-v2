import { endpoint } from '../../lib/api';
import { updatePerson } from '../../lib/people';
import { updateMeSchema } from '../../lib/validation';

export const prerender = false;
export const PATCH = endpoint({ role: 'mentor', schema: updateMeSchema }, ({ input, person }) =>
  updatePerson(person.id, { displayName: input.displayName }),
);
