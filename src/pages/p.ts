import { campaignRedirect } from '../app';

export const prerender = false;

// ffly.app/p: Threads promo replies, (owner, 2026-12-08: "without go at all"; q and w went to deal pages 2026-12-27; codes in META_STATE copy/go-codes.md)
export const GET = campaignRedirect('p');
export const HEAD = GET;
