import { endpoint } from '../../../../lib/api';
import { answer } from '../../../../lib/events';
import { registrationSchema } from '../../../../lib/validation';

export const prerender = false;
export const PUT = endpoint({ role: 'mentor', schema: registrationSchema }, ({ input, person, params }) =>
  answer(params['id'] ?? '', person, input),
);
