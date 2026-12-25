import { endpoint } from '../../../lib/api';
import { revokeInvitation } from '../../../lib/people';

export const prerender = false;
export const DELETE = endpoint({ role: 'organizer' }, ({ params }) => revokeInvitation(params['id'] ?? ''));
