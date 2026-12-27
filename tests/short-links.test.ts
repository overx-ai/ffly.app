import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEAL_CITIES, DEAL_DESTINATIONS } from '../src/app';

const { redirects } = JSON.parse(readFileSync('vercel.json', 'utf8')) as { redirects: { source: string; destination: string }[] };
const short = redirects.filter((r) => r.source.length === 2);

// ffly.by/v on a deal picture opens the same fares (owner, 2026-12-27: "1 character after ffly.app/, each one must route correctly")
describe('one-character links', () => {
  it('has one destination per character, none of them a page', () => {
    const codes = short.map((r) => r.source.slice(1));
    const pages = readdirSync('src/pages').map((name) => name.split('.')[0]);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes.filter((code) => pages.includes(code))).toEqual([]);
  });

  it.each(short)('$source opens a deals page that $destination builds', ({ destination }) => {
    const url = new URL(destination);
    const path = url.pathname.match(/^(?:\/ru)?\/deals(?:\/to\/(?<place>[a-z-]+)|\/(?<city>[a-z]{3}))?$/);
    expect(path).not.toBeNull();
    const { place, city } = path!.groups!;
    if (place) expect(DEAL_DESTINATIONS.map((d) => d.slug)).toContain(place);
    else if (city) expect(DEAL_CITIES.some((c) => c.code.toLowerCase() === city && c.seeded && (c.hosts as readonly string[]).includes(url.host))).toBe(true);
    else expect(url.searchParams.get('from')).toMatch(/^[A-Z]{3}$/);
    expect([null, 'round']).toContain(url.searchParams.get('trip'));
  });
});
