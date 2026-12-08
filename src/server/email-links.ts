// ffly-site spec 031: the pages an alert email's link opens live on this site (ffly.app/e/…, ffly.by/e/…), served by
// ffly-api (1B-bots spec 677). The site passes the request through and says which site it is, so the page links back here.
import { FFLY_API_BASE } from '../app';

export const EMAIL_LINK_ACTIONS = ['confirm', 'unsubscribe', 'go.js'] as const;
export const SITE_HEADER = 'X-Ffly-Site';
const FORWARDED = ['accept-language', 'content-type', 'user-agent'] as const;
const RETURNED = ['content-type', 'cache-control'] as const;

export type Upstream = (url: string, init: RequestInit) => Promise<Response>;

export async function passThrough(request: Request, action: string, upstream: Upstream = fetch): Promise<Response> {
  if (!(EMAIL_LINK_ACTIONS as readonly string[]).includes(action)) return new Response('Not found', { status: 404 });
  const url = new URL(request.url);
  const headers = new Headers({ [SITE_HEADER]: url.origin });
  for (const name of FORWARDED) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const post = request.method === 'POST';
  const answer = await upstream(`${FFLY_API_BASE}/deal-filters/${action}${url.search}`, {
    method: post ? 'POST' : 'GET',
    headers,
    body: post ? await request.text() : undefined,
    redirect: 'manual',
  });
  const out = new Headers();
  for (const name of RETURNED) {
    const value = answer.headers.get(name);
    if (value) out.set(name, value);
  }
  // A page carrying a signed token is never cached by a shared cache, nor its address sent on.
  if (action !== 'go.js') out.set('cache-control', 'no-store');
  out.set('referrer-policy', 'no-referrer');
  out.set('x-robots-tag', 'noindex');
  return new Response(await answer.arrayBuffer(), { status: answer.status, headers: out });
}
