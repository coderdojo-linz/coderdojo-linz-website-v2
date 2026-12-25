import { endpoint } from '../../../../lib/api';
import { resetLogin } from '../../../../lib/people';

export const prerender = false;
export const DELETE = endpoint({ role: 'organizer' }, ({ params }) => resetLogin(params['id'] ?? ''));
