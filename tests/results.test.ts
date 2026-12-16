import { describe, expect, it } from 'vitest';
import type { Leg, Route, SearchRequest, SearchView } from '../src/scripts/ffly-api';
import { bookLinks, emptyExplanation, kitGroups, routeRows, safeLink, shiftedRequest, warningsOf } from '../src/scripts/results';

const names: Record<string, string> = { WAW: 'Warsaw', MAD: 'Madrid', AMS: 'Amsterdam' };
const format = {
  name: (code: string) => names[code] ?? code,
  money: (n: number) => `€${n}`,
  day: (iso: string) => iso.slice(5),
  stay: (from: string, to?: string | null) => [from, to].filter(Boolean).map((iso) => iso!.slice(5)).join(' – '),
};

const leg = (over: Partial<Leg>): Leg => ({
  from_place: 'WAW',
  to_place: 'MAD',
  origin: 'WAW',
  dest: 'MAD',
  stops: 0,
  day: '2026-11-01',
  dep: '10:00',
  arr: '14:00',
  price: 40,
  carrier: 'Ryanair',
  link: 'https://example.com/book?marker=1',
  ...over,
});

const full: Route = {
  locked: false,
  price: 120,
  n_cities: 2,
  places: ['WAW', 'MAD', 'AMS', 'WAW'],
  nights: [2, 3],
  legs: [
    leg({}),
    leg({ from_place: 'MAD', to_place: 'AMS', origin: 'MAD', dest: 'AMS', day: '2026-11-03', stops: 1 }),
    leg({ from_place: 'AMS', to_place: 'WAW', origin: 'AMS', dest: 'WAW', day: '2026-11-06', dep: '06:30', arr: '23:40' }),
  ],
};
const locked: Route = { locked: true, price: 150, n_cities: 3 };
const view = (routes: Route[], more = 0) => ({ routes, more_routes: more }) as Pick<SearchView, 'routes' | 'more_routes'>;

describe('warningsOf', () => {
  it('flags stops, departures before 07:00 and late arrivals once each', () => {
    expect(warningsOf(full.legs!)).toEqual(['stops', 'early', 'late']);
    expect(warningsOf([leg({})])).toEqual([]);
    expect(warningsOf([leg({ arr: '21:00', flags: ['after_midnight'] })])).toEqual(['late']);
    expect(warningsOf([leg({ dep: '07:00' })])).toEqual([]);
  });
});

describe('routeRows', () => {
  it('builds a full row with leg rows from routes that carry legs', () => {
    const [row] = routeRows(view([full]), format).rows;
    expect(row).toMatchObject({
      rank: 1,
      kind: 'full',
      route: 'Warsaw → Madrid → Amsterdam → Warsaw',
      dates: '11-01 – 11-06',
      nights: '2 · 3',
      flights: 3,
      warnings: ['stops', 'early', 'late'],
      total: '€120',
    });
    expect(row.legs[1]).toEqual({
      day: '11-03',
      time: '10:00–14:00',
      from: 'Madrid',
      fromCode: 'MAD',
      to: 'Amsterdam',
      toCode: 'AMS',
      carrier: 'Ryanair',
      stops: 1,
      price: '€40',
      book: [{ kind: 'link', url: 'https://example.com/book?marker=1' }],
      nights: 3,
    });
  });

  it('gives each leg the nights at its destination, and none to the flight back', () => {
    const [row] = routeRows(view([full]), format).rows;
    expect(row.legs.map((l) => l.nights)).toEqual([2, 3, undefined]);
    const noNights: Route = { ...full, nights: null };
    expect(routeRows(view([noNights]), format).rows[0].legs.map((l) => l.nights)).toEqual([undefined, undefined, undefined]);
  });

  it('locks the tail, and counts more routes only beyond the locked rows shown', () => {
    const { rows, more } = routeRows(view([full, full, full, locked, locked], 5), format);
    expect(rows.map((r) => r.kind)).toEqual(['full', 'full', 'full', 'locked', 'locked']);
    expect(rows[3]).toMatchObject({ rank: 4, nCities: 3, total: '€150', legs: [] });
    expect(more).toBe(3);
    expect(routeRows(view([full, locked], 1), format).more).toBe(0);
  });

  it('shows a route with places but no legs without details', () => {
    const partial: Route = { locked: true, price: 99, n_cities: 2, places: ['WAW', 'MAD', 'WAW'], nights: [3] };
    const [row] = routeRows(view([partial]), format).rows;
    expect(row).toMatchObject({ kind: 'partial', route: 'Warsaw → Madrid → Warsaw', nights: '3', legs: [] });
  });
});

describe('safeLink', () => {
  it('passes https links through as they are and refuses anything else', () => {
    expect(safeLink('https://example.com/a?marker=1&x=2')).toBe('https://example.com/a?marker=1&x=2');
    expect(safeLink('http://example.com/')).toBeUndefined();
    expect(safeLink('javascript:alert(1)')).toBeUndefined();
    expect(safeLink('not a url')).toBeUndefined();
    expect(safeLink(null)).toBeUndefined();
  });
});

describe('bookLinks and kitGroups (contract 1.12.0)', () => {
  const offers = [
    { kind: 'direct' as const, url: 'https://airline.example/book' },
    { kind: 'partner' as const, url: 'http://partner.example/insecure' },
  ];

  it('keeps https offers in the API order and falls back to the leg link without any', () => {
    expect(bookLinks(leg({ offers }), true)).toEqual([{ kind: 'direct', url: 'https://airline.example/book' }]);
    expect(bookLinks(leg({ offers: null }), true)).toEqual([{ kind: 'link', url: 'https://example.com/book?marker=1' }]);
    expect(bookLinks(leg({ offers }), false)).toEqual([{ kind: 'link', url: 'https://example.com/book?marker=1' }]);
    expect(bookLinks(leg({ offers: [], link: null }), true)).toEqual([]);
  });

  const stay = (seller: string, city: string, url: string, check_in: string, check_out: string) => ({ kind: 'hotel', seller, city, url, check_in, check_out });

  it('gives each hotel partner its own menu of cities, dates as sent', () => {
    const groups = kitGroups(
      [
        stay('One', 'MAD', 'https://one.example/mad', '2027-02-12', '2027-02-15'),
        stay('Two', 'MAD', 'https://two.example/mad', '2027-02-12', '2027-02-15'),
        stay('One', 'AMS', 'https://one.example/ams', '2027-02-15', '2027-02-18'),
        stay('Two', 'AMS', 'https://two.example/ams', '2027-02-15', '2027-02-18'),
      ],
      format,
    );
    const texts = ['Madrid, 02-12 – 02-15', 'Amsterdam, 02-15 – 02-18'];
    expect(groups.map((group) => group.kind)).toEqual(['hotel']);
    expect(groups[0].partners.map(({ name, stops }) => [name, stops.map((stop) => stop.text)])).toEqual([['One', texts], ['Two', texts]]);
    expect(groups[0].partners[1].stops[1].url).toBe('https://two.example/ams');
  });

  it('makes one entry of a link several cities share, naming none of them', () => {
    const groups = kitGroups(
      [
        stay('One', 'MAD', 'https://one.example', '2027-02-12', '2027-02-15'),
        stay('One', 'AMS', 'https://one.example', '2027-02-15', '2027-02-18'),
        stay('One', 'WAW', 'https://one.example/waw', '2027-02-18', '2027-02-20'),
      ],
      format,
    );
    expect(groups[0].partners).toEqual([
      { name: 'One', stops: [{ text: '', url: 'https://one.example' }, { text: 'Warsaw, 02-18 – 02-20', url: 'https://one.example/waw' }] },
    ]);
  });

  it('keeps the order of lines, skips unknown kinds and unsafe links, and reads a missing seller as no name', () => {
    const groups = kitGroups(
      [
        { kind: 'insurance', url: 'https://cover.example' },
        { kind: 'esim', url: 'https://esim.example' },
        { kind: 'car', url: 'https://car.example' },
        { kind: 'transfer', seller: 'Ride', url: 'https://ride.example', city: 'MAD', check_in: '2027-02-12' },
        { kind: 'hotel', seller: 'One', url: 'http://one.example', city: 'MAD' },
        { kind: 'hotel', seller: 'One', url: 'javascript:alert(1)', city: 'MAD' },
      ],
      format,
    );
    expect(groups).toEqual([
      { kind: 'transfer', partners: [{ name: 'Ride', stops: [{ text: 'Madrid, 02-12', url: 'https://ride.example' }] }] },
      { kind: 'esim', partners: [{ name: '', stops: [{ text: '', url: 'https://esim.example' }] }] },
      { kind: 'insurance', partners: [{ name: '', stops: [{ text: '', url: 'https://cover.example' }] }] },
    ]);
  });
});

describe('daytime (contract 1.27.0)', () => {
  it('a full route carries its daytime label, a locked one nothing', () => {
    const rows = routeRows(view([{ ...full, daytime: true }, { ...full, daytime: false }, { ...locked, daytime: true }]), format).rows;
    expect(rows.map((row) => row.daytime)).toEqual([true, false, undefined]);
  });

  it('a route from an older answer has no label', () => {
    expect(routeRows(view([full]), format).rows[0].daytime).toBeUndefined();
  });
});

describe('emptyExplanation (contract 1.27.0)', () => {
  const request: SearchRequest = {
    start: 'SEA',
    ends: ['SEA'],
    cities: ['REK', 'AMS'],
    date_from: '2027-01-10',
    date_to: '2027-01-20',
    min_nights: 2,
    max_nights: 4,
    client_request_id: 'r1',
  };
  const today = '2027-01-05';
  const empty = (over: Partial<SearchView>) => ({ routes: [], ...over }) as Pick<SearchView, 'routes' | 'empty_reason' | 'empty_leg' | 'nearest_dates'>;

  it('gives the reason as the message key', () => {
    for (const reason of ['no_fares', 'filtered', 'dates_dont_chain'] as const) {
      expect(emptyExplanation(empty({ empty_reason: reason }), request, today)).toEqual({ reason, windows: [] });
    }
  });

  it('names the leg that has no fares', () => {
    const view = empty({ empty_reason: 'no_fares_for_leg', empty_leg: { from: 'SEA', to: 'REK' } });
    expect(emptyExplanation(view, request, today)).toEqual({ reason: 'no_fares_for_leg', leg: { from: 'SEA', to: 'REK' }, windows: [] });
    expect(emptyExplanation(empty({ empty_reason: 'no_fares_for_leg' }), request, today)?.reason).toBe('no_fares');
  });

  it('explains nothing without a known reason, or with routes', () => {
    expect(emptyExplanation(empty({}), request, today)).toBeUndefined();
    expect(emptyExplanation(empty({ empty_reason: 'mystery' as never }), request, today)).toBeUndefined();
    expect(emptyExplanation({ routes: [full], empty_reason: 'no_fares' }, request, today)).toBeUndefined();
  });

  it('shifts the window to each nearest date and keeps its length', () => {
    const view = empty({ empty_reason: 'no_fares', nearest_dates: ['2027-01-14', '2027-01-03', 'soon', '2027-13-45', '2027-01-14', '2027-02-01'] });
    expect(emptyExplanation(view, request, today)!.windows).toEqual([
      { date_from: '2027-01-14', date_to: '2027-01-24' },
      { date_from: '2027-02-01', date_to: '2027-02-11' },
    ]);
  });

  it('moves the date pins with the window and leaves the skipped flights behind', () => {
    const skipped = { ...request, excluded: [{ source: 's', origin: 'SEA', dest: 'REK', day: '2027-01-10', dep: '07:00' }] };
    const pinned = { ...skipped, pinned: [{ city: 'AMS', date_from: '2027-01-15', date_to: '2027-01-16' }] };
    const moved = shiftedRequest(pinned, { date_from: '2027-01-14', date_to: '2027-01-24' });
    expect(moved).toMatchObject({
      date_from: '2027-01-14',
      date_to: '2027-01-24',
      pinned: [{ city: 'AMS', date_from: '2027-01-19', date_to: '2027-01-20' }],
    });
    expect(moved).not.toHaveProperty('excluded');
    expect(shiftedRequest(request, { date_from: '2027-01-14', date_to: '2027-01-24' })).not.toHaveProperty('pinned');
  });
});
