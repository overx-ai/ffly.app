import { campaignRedirect } from '../app';

export const prerender = false;

// ffly.app/w: Threads promo replies, one of p, q, w (owner, 2026-12-08: "without go at all"; codes in META_STATE copy/go-codes.md)
export const GET = campaignRedirect('w');
export const HEAD = GET;
