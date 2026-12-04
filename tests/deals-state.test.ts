import { describe, expect, it, vi } from 'vitest';
import { DEAL_CITIES, DEALS } from '../src/app';
import type { Deal } from '../src/scripts/ffly-api';
import { addressOf, barWidth, boardOf, bookmarkHint, cityPage, codesOf, foundAgo, hintSettled, movesOnOpening, nightsOf, parseState, pathOf, planLink, readOrigins, safeBookUrl, serialise, settleHint, sortDeals, writeOrigins } from '../src/scripts/deals-state';

const q = (query: string) => new URLSearchParams(query);
const deal = (over: Partial<Deal> = {}): Deal => ({
  id: 'BER-PMI-20261231',
  origin: 'BER',
  dest: 'PMI',
  depart: '2026-12-31',
  return: null,
  price: 22,
  currency: 'EUR',
  usual_price: 94,
  discount_pct: 76,
  tier: 'incredible',
  book_url: 'https://booking.example/x',
  found_at: 1_795_304_087,
  ...over,
});

describe('URL state', () => {
  it('puts the path city first, then from=, and reads trip and min', () => {
    expect(parseState(q('from=lon,BER,xx,PAR&trip=round&min=super'), 'BER', [])).toEqual({ origins: ['BER', 'LON', 'PAR'], trip: 'round', min: 'super' });
    expect(parseState(q('trip=nope&min=huge'), undefined, [])).toEqual({ origins: [], trip: 'oneway', min: 'good' });
  });

  it('opens /deals on the stored cities only when the link names none, capped by the contract', () => {
    expect(parseState(q(''), undefined, ['LON', 'AMS']).origins).toEqual(['LON', 'AMS']);
    expect(parseState(q('from=MAD'), undefined, ['LON']).origins).toEqual(['MAD']);
    expect(parseState(q(''), 'BER', ['LON']).origins).toEqual(['BER']);
    expect(codesOf('AAA,BBB,CCC,DDD,EEE,FFF')).toHaveLength(DEALS.maxOrigins);
  });

  it('serialises to a bookmark that parses back, on the first city\'s page with the others in from=', () => {
    const state = { origins: ['BER', 'LON'], trip: 'round' as const, min: 'incredible' as const };
    const path = serialise(state, 'de');
    expect(path).toBe('/de/deals/ber?from=LON&trip=round&min=incredible');
    const [, query] = path.split('?');
    expect(parseState(q(query), 'BER', [])).toEqual(state);
    expect(serialise({ origins: ['BER'], trip: 'oneway', min: 'good' }, '')).toBe('/deals/ber');
  });

  it('moves to the first city\'s page from anywhere, and keeps /deals?from= for a city without one (bug 008)', () => {
    const one = (origins: string[]) => ({ origins, trip: 'oneway' as const, min: 'good' as const });
    expect(serialise(one(['WAR']), '')).toBe('/deals/war');
    expect(serialise(one(['LON', 'WAR']), 'no')).toBe('/no/deals/lon?from=WAR');
    expect(serialise(one(['KTW', 'WAR']), '')).toBe('/deals?from=KTW,WAR');
    expect(serialise(one([]), 'pl')).toBe('/pl/deals');
    expect(cityPage(['KTW'])).toBeUndefined();
    expect(pathOf('/deals/war?from=LON')).toBe('/deals/war');
  });

  it('moves on opening, but never on Back or Forward, nor when a deals page linked here (bug 008)', () => {
    const site = 'https://ffly.app';
    expect(movesOnOpening('navigate', '', site)).toBe(true);
    expect(movesOnOpening('navigate', `${site}/search`, site)).toBe(true);
    expect(movesOnOpening('navigate', 'https://www.google.com/', site)).toBe(true);
    expect(movesOnOpening('back_forward', '', site)).toBe(false);
    expect(movesOnOpening('navigate', `${site}/no/deals/war`, site)).toBe(false);
    expect(movesOnOpening('navigate', `${site}/deals`, site)).toBe(false);
  });

  it('keeps parameters that are not its own in the address bar', () => {
    expect(addressOf('/deals?from=LON', '?from=BER&utm_source=x&trip=round&gclid=y')).toBe('/deals?from=LON&utm_source=x&gclid=y');
    expect(addressOf('/deals/ber', '?min=super')).toBe('/deals/ber');
  });

  it('remembers origins and survives blocked storage', () => {
    const box = new Map<string, string>();
    const storage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) };
    writeOrigins(storage, ['BER', 'LON']);
    expect(readOrigins(storage)).toEqual(['BER', 'LON']);
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(() => writeOrigins(blocked, ['BER'])).not.toThrow();
    expect(readOrigins(blocked)).toEqual([]);
  });
});

describe('board decisions', () => {
  it('sorts by how far below usual, then by fare', () => {
    const sorted = sortDeals([deal({ id: 'a', discount_pct: 40 }), deal({ id: 'b', discount_pct: 76, price: 30 }), deal({ id: 'c', discount_pct: 76, price: 20 })]);
    expect(sorted.map((d) => d.id)).toEqual(['c', 'b', 'a']);
  });

  it('opens Book only on an https URL', () => {
    expect(safeBookUrl('https://booking.example/x')).toBe('https://booking.example/x');
    expect(safeBookUrl('http://booking.example/x')).toBeUndefined();
    expect(safeBookUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeBookUrl(null)).toBeUndefined();
  });

  it('plans a trip on the web search with the locale prefix', () => {
    expect(planLink(deal(), '')).toBe('/search?from=BER&cities=PMI');
    expect(planLink(deal(), 'no')).toBe('/no/search?from=BER&cities=PMI');
  });

  it('shows the locked row only while deals are held back, and empty only when there are none at all', () => {
    expect(boardOf({ deals: [deal()], locked_count: 12 })).toMatchObject({ locked: 12, empty: false });
    expect(boardOf({ deals: [deal()], locked_count: 0 })).toMatchObject({ locked: 0, empty: false });
    expect(boardOf({ deals: [], locked_count: 5 })).toMatchObject({ locked: 5, empty: false });
    expect(boardOf({ deals: [], locked_count: 0 })).toMatchObject({ locked: 0, empty: true });
  });

  it('drops a malformed deal and keeps the rest', () => {
    const bad = [{ depart: 'soon' }, { found_at: NaN }, { return: '2026-12-01' }, { price: undefined }] as Partial<Deal>[];
    const board = boardOf({ deals: [...bad.map((over) => deal(over)), deal({ id: 'ok' })], locked_count: 0 });
    expect(board.deals.map((d) => d.id)).toEqual(['ok']);
  });

  it('counts nights, the found time and the bar', () => {
    expect(nightsOf(deal())).toBeUndefined();
    expect(nightsOf(deal({ return: '2027-01-03' }))).toBe(3);
    const found = 1_795_304_087;
    expect(foundAgo(found, found * 1000 + 40 * 60_000, 'en-GB')).toMatch(/^40 min\.? ago$/);
    expect(foundAgo(found, found * 1000 + 3 * 3_600_000, 'en-GB')).toMatch(/^3 hr\.? ago$/);
    expect(barWidth(0)).toBe(0);
    expect(barWidth(DEALS.barFullPct * 2)).toBe(100);
  });
});

describe('city pages', () => {
  it('registers exactly the seeded hubs', async () => {
    vi.stubEnv('SITE', 'https://ffly.app');
    const { LOCALIZED_SLUGS, SITE_PAGES, dealSlug } = await import('../src/site-pages');
    const seeded = DEAL_CITIES.filter((c) => c.seeded).map((c) => dealSlug(c.code)).sort();
    const hubs = (slugs: readonly string[]) => slugs.filter((slug) => slug.startsWith('deals/')).sort();
    expect(hubs(SITE_PAGES.map((p) => p.slug))).toEqual(seeded);
    expect(hubs(LOCALIZED_SLUGS)).toEqual(seeded);
  });
});

describe('bookmarkHint', () => {
  const fresh = { settled: false, standalone: false, returning: false, pro: false };
  it('asks a new Free or signed-out visitor only', () => {
    expect(bookmarkHint(fresh)).toBe(true);
    for (const key of ['settled', 'standalone', 'returning', 'pro'] as const) expect(bookmarkHint({ ...fresh, [key]: true })).toBe(false);
  });
  it('stays settled once closed, and works without storage', () => {
    const box = new Map<string, string>();
    const storage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) };
    expect(hintSettled(storage)).toBe(false);
    settleHint(storage);
    expect(hintSettled(storage)).toBe(true);
    expect(hintSettled(undefined)).toBe(false);
  });
});
