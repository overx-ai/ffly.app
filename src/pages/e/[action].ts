import type { APIRoute } from 'astro';
import { passThrough } from '../../server/email-links';

export const prerender = false;

export const GET: APIRoute = ({ request, params }) => passThrough(request, params.action ?? '');
export const POST = GET;
