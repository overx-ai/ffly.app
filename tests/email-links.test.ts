import { describe, expect, it, vi } from 'vitest';
import { passThrough, SITE_HEADER, type Upstream } from '../src/server/email-links';

const upstream = (body = '<p>ok</p>', status = 200, type = 'text/html; charset=utf-8') =>
  vi.fn<Upstream>(async () => new Response(body, { status, headers: { 'content-type': type } }));

describe('email link pages (spec 031)', () => {
  it('passes a link through to ffly-api with the site, the query and the reader language', async () => {
    const api = upstream();
    const request = new Request('https://ffly.by/e/confirm?t=abc.def', { headers: { 'Accept-Language': 'ru' } });
    const answer = await passThrough(request, 'confirm', api);
    const [url, init] = api.mock.calls[0];
    expect(url).toBe('https://api.overx.ai/ffly/deal-filters/confirm?t=abc.def');
    expect(new Headers(init.headers).get(SITE_HEADER)).toBe('https://ffly.by');
    expect(new Headers(init.headers).get('accept-language')).toBe('ru');
    expect(init.method).toBe('GET');
    expect(answer.status).toBe(200);
    expect(answer.headers.get('cache-control')).toBe('no-store');
    expect(await answer.text()).toBe('<p>ok</p>');
  });

  it('forwards the form POST body and keeps a bad link 400', async () => {
    const api = upstream('<p>expired</p>', 400);
    const request = new Request('https://ffly.app/e/unsubscribe?t=x', {
      method: 'POST', body: 'List-Unsubscribe=One-Click', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    const answer = await passThrough(request, 'unsubscribe', api);
    expect(api.mock.calls[0][1].method).toBe('POST');
    expect(api.mock.calls[0][1].body).toBe('List-Unsubscribe=One-Click');
    expect(answer.status).toBe(400);
  });

  it('answers 404 for anything but the three link paths, without calling the API', async () => {
    const api = upstream();
    expect((await passThrough(new Request('https://ffly.app/e/meta'), 'meta', api)).status).toBe(404);
    expect(api).not.toHaveBeenCalled();
  });
});
