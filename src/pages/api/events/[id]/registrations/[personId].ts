import { endpoint } from '../../../../../lib/api';
import { answerFor } from '../../../../../lib/events';
import { registrationSchema } from '../../../../../lib/validation';

export const prerender = false;
export const PUT = endpoint({ role: 'organizer', schema: registrationSchema }, ({ input, person, params }) =>
  answerFor(params['id'] ?? '', params['personId'] ?? '', input, person.id),
);
