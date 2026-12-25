import { endpoint } from '../../../../lib/api';
import { createWorkshopSchema } from '../../../../lib/validation';
import { createWorkshop } from '../../../../lib/workshops';

export const prerender = false;
export const POST = endpoint({ role: 'organizer', schema: createWorkshopSchema }, ({ input, person, params }) =>
  createWorkshop(params['id'] ?? '', input, person.id),
);
