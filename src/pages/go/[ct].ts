import type { APIRoute } from 'astro';
import { campaignUrl } from '../../app';

export const prerender = false;

export const GET: APIRoute = ({ params, redirect }) => redirect(campaignUrl(params.ct ?? ''), 307);
// link checkers and previews ask with HEAD first
export const HEAD = GET;
