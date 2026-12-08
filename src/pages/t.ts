import { campaignRedirect } from '../app';

export const prerender = false;

// ffly.app/t: the Threads profile link (owner, 2026-11-30: "as few symbols as possible"), same campaign as /go/th-bio
export const GET = campaignRedirect('th-bio');
export const HEAD = GET;
