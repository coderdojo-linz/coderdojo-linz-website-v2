import { endpoint } from '../../../../lib/api';
import { createInvitation } from '../../../../lib/people';

export const prerender = false;
export const POST = endpoint({ role: 'organizer' }, ({ person, params }) => createInvitation(params['id'] ?? '', person.id));
