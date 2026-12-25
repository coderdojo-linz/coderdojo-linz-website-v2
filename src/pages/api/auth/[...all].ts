import type { APIRoute } from 'astro';
import { auth } from '../../../lib/auth';

export const prerender = false;
export const GET: APIRoute = ({ request }) => auth.handler(request);
export const POST: APIRoute = ({ request }) => auth.handler(request);
