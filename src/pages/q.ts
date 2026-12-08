import { campaignRedirect } from '../app';

export const prerender = false;

// ffly.app/q: Threads promo replies, one of p, q, w (owner, 2026-12-08: "without go at all"; codes in META_STATE copy/go-codes.md)
export const GET = campaignRedirect('q');
export const HEAD = GET;
