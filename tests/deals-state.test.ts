import { describe, expect, it, vi } from 'vitest';
import { DEAL_CITIES, DEAL_DESTINATION_ORIGINS, DEAL_DESTINATIONS, DEALS } from '../src/app';
import type { Deal } from '../src/scripts/ffly-api';
import { addressOf, barWidth, boardOf, bookmarkHint, cityPage, codesOf, dealCount, dealKey, flightLength, foundAgo, hintSettled, movesOnOpening, nightsOf, parseState, pathOf, planLink, readOrigins, safeBookUrl, serialise, settleHint, showAllOffered, sortDeals, writeOrigins } from '../src/scripts/deals-state';

const q = (query: string) => new URLSearchParams(query);
const bali = { code: 'DPS' as const, slug: 'bali', origins: ['MSQ', 'MOW', 'LED', 'SVX', 'OVB'] };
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

  it('opens a destination page on its edition\'s cities, not the stored ones, unless from= names others (spec 035)', () => {
    expect(parseState(q(''), undefined, ['WAR'], bali).origins).toEqual(bali.origins);
    expect(parseState(q('from=war,lon'), undefined, ['BER'], bali).origins).toEqual(['WAR', 'LON']);
    // serialise drops from= only for the defaults as parsed: a list codesOf would cap or reorder never round-trips.
    for (const origins of Object.values(DEAL_DESTINATION_ORIGINS)) expect(codesOf(origins.join(','))).toEqual(origins);
  });

  it('keeps a destination page on its own path, never a city page, naming its cities only when not the defaults', () => {
    expect(serialise({ origins: [...bali.origins], trip: 'oneway', min: 'good' }, '', bali)).toBe('/deals/to/bali');
    const state = { origins: ['WAR', 'LON'], trip: 'round' as const, min: 'super' as const };
    const path = serialise(state, 'pl', bali);
    expect(path).toBe('/pl/deals/to/bali?from=WAR,LON&trip=round&min=super');
    expect(parseState(q(path.split('?')[1]), undefined, [], bali)).toEqual(state);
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

  it('tags an Aviasales link as the web, whatever the feed stored, and touches no other link', () => {
    const link = (tag: string) => `https://www.aviasales.com/search/WAW1211BCN1?t=x&marker=12345${tag}`;
    expect(safeBookUrl(link('.ios_deals'))).toBe(link('.web_deals'));
    expect(safeBookUrl(link('.ios_deals') + '&a=b')).toBe(link('.web_deals') + '&a=b');
    expect(safeBookUrl(link(''))).toBe(link(''));
    expect(safeBookUrl('https://booking.example/ios_deals')).toBe('https://booking.example/ios_deals');
  });

  it('plans a trip on the web search with the locale prefix', () => {
    expect(planLink(deal(), '')).toBe('/search?from=BER&cities=PMI');
    expect(planLink(deal(), 'no')).toBe('/no/search?from=BER&cities=PMI');
  });

  it('is empty only without deals, and never reads locked_count: every deal is free (ffly API 1.29.0)', () => {
    expect(boardOf({ deals: [deal()] })).toMatchObject({ empty: false, newest: deal().found_at });
    expect(boardOf({ deals: [] })).toEqual({ deals: [], empty: true, newest: undefined });
    expect(boardOf({ deals: [], locked_count: 5 } as never)).not.toHaveProperty('locked');
  });

  it('counts every matched deal and offers the rest only when the API held some back (bug 482)', () => {
    const top = { deals: [deal(), deal({ id: 'b' })] };
    expect(dealCount({ ...top, total: 1633 })).toBe(1633);
    expect(showAllOffered({ ...top, total: 1633 })).toBe(true);
    expect(showAllOffered({ ...top, total: 2 })).toBe(false);
    expect(dealCount(top)).toBe(2);
    expect(showAllOffered(top)).toBe(false);
  });

  it('drops a malformed deal and keeps the rest', () => {
    const bad = [{ depart: 'soon' }, { found_at: NaN }, { return: '2026-12-01' }, { price: undefined }] as Partial<Deal>[];
    const board = boardOf({ deals: [...bad.map((over) => deal(over)), deal({ id: 'ok' })] });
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

  it('says a flight\'s length in the page\'s language, and nothing when it is unknown (ffly API 1.45.0)', () => {
    expect(flightLength(340, 'ru')).toBe('5\u00a0ч\u00a040\u00a0мин');
    expect(flightLength(120, 'pl')).toBe('2\u00a0godz.');
    expect(flightLength(45, 'fr')).toBe('45\u00a0min');
    for (const unknown of [null, undefined, 0, Number.NaN]) expect(flightLength(unknown, 'en')).toBe('');
  });
});

describe('city pages', () => {
  const edition = async (origin: string) => {
    vi.resetModules();
    vi.stubEnv('SITE', origin);
    return { ...(await import('../src/site-pages')), ...(await import('../src/deal-cities')) };
  };
  const hubs = (slugs: readonly string[]) => slugs.filter((slug) => /^deals\/[a-z]{3}$/.test(slug)).sort();
  const paths = (built: { params: { city: string } }[]) => built.map((p) => p.params.city);

  it('registers exactly the seeded hubs, whichever host has them', async () => {
    const { LOCALIZED_SLUGS, SITE_PAGES, dealSlug } = await edition('https://ffly.app');
    const seeded = DEAL_CITIES.filter((c) => c.seeded).map((c) => dealSlug(c.code)).sort();
    expect(hubs(SITE_PAGES.map((p) => p.slug))).toEqual(seeded);
    expect(hubs(LOCALIZED_SLUGS)).toEqual(seeded);
  });

  it('builds the five destination pages in each edition\'s languages, from its own default cities (spec 035)', async () => {
    const app = await edition('https://ffly.app');
    const destinations = DEAL_DESTINATIONS.map((d) => `deals/to/${d.slug}`).sort();
    expect(app.SITE_PAGES.map((p) => p.slug).filter((slug) => slug.startsWith('deals/to/')).sort()).toEqual(destinations);
    expect(app.LOCALIZED_SLUGS.filter((slug) => slug.startsWith('deals/to/')).sort()).toEqual(destinations);
    expect(app.dealDestinationPaths(['en', 'de'])).toHaveLength(10);
    expect(app.dealDestinationPaths(['en', 'de'])).toContainEqual({ params: { lang: 'de', slug: 'nha-trang' }, props: { lang: 'de', dest: 'CXR' } });
    expect(app.DESTINATION_ORIGINS).toEqual(['LON', 'PAR', 'BER', 'AMS', 'WAR']);
    expect(app.sitemapLangs('deals/to/bali')).toHaveLength(12);
    const by = await edition('https://ffly.by');
    expect(by.dealDestinationPaths(['ru'])).toContainEqual({ params: { slug: 'bali' }, props: { lang: 'ru', dest: 'DPS' } });
    expect(by.DESTINATION_ORIGINS).toEqual(['MSQ', 'MOW', 'LED', 'SVX', 'OVB']);
    expect(by.pathFor('deals/to/da-nang', 'ru')).toBe('/deals/to/da-nang');
  });

  it('builds no page for ffly.by\'s own hubs on ffly.app, the /ru copies included', async () => {
    const site = await edition('https://ffly.app');
    expect(site.SEEDED_CITIES).toEqual(expect.arrayContaining(['WAR', 'VNO']));
    expect(site.SEEDED_CITIES).not.toContain('MSQ');
    expect(paths(site.dealCityPaths(['en', 'ru']))).not.toContain('msq');
    expect(site.sitemapLangs('deals/msq')).toEqual([]);
    expect(site.alternates('deals/war').map((a) => a.hreflang)).toHaveLength(14);
  });

  it('gives ffly.by its seeded hubs at the root, in Russian alone, with no x-default', async () => {
    const site = await edition('https://ffly.by');
    expect(site.SEEDED_CITIES).toEqual(expect.arrayContaining(['WAR', 'VNO', 'MSQ', 'MOW', 'LED', 'KZN', 'AER', 'SVX', 'KUF']));
    for (const city of ['ROV', 'CEK', 'IKT', 'KJA', 'PEE']) expect(site.SEEDED_CITIES).not.toContain(city);
    expect(site.dealCityPaths(['ru'])).toContainEqual({ params: { city: 'msq' }, props: { lang: 'ru', city: 'MSQ' } });
    expect(site.alternates('deals/msq')).toEqual([{ hreflang: 'ru', href: 'https://ffly.by/deals/msq' }]);
    expect(site.sitemapLangs('deals/msq')).toEqual(['ru']);
    expect(site.hasPage('deals/msq', 'de')).toBe(false);
    expect(site.hasPage('deals/war', 'de')).toBe(true);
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

describe('a deal’s price history card', () => {
  it('keeps the same key for the same route and trip, never another trip’s', () => {
    expect(dealKey({ origin: 'MSQ', dest: 'IST', trip: 'one_way' })).toBe(dealKey({ origin: 'MSQ', dest: 'IST', trip: 'one_way' }));
    expect(dealKey({ origin: 'MSQ', dest: 'IST', trip: 'one_way' })).not.toBe(dealKey({ origin: 'MSQ', dest: 'IST', trip: 'round_trip' }));
  });

  it('gives each deal of one route its own card, even in one month (bugs 012, 013)', () => {
    const early = { origin: 'MSQ', dest: 'DXB', trip: 'round_trip', depart: '2026-12-03', back: '2026-12-10' };
    expect(dealKey(early)).not.toBe(dealKey({ ...early, depart: '2026-12-15', back: '2026-12-24' }));
    expect(dealKey(early)).not.toBe(dealKey({ ...early, back: '2026-12-12' }));
    const oneWay = { origin: 'MSQ', dest: 'DXB', trip: 'one_way', depart: '2026-12-03' };
    expect(dealKey({ ...oneWay, back: '' })).toBe(dealKey(oneWay));
  });
});
