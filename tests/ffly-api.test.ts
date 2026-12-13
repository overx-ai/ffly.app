import { afterEach, describe, expect, it, vi } from 'vitest';
import { FFLY_API_BASE } from '../src/app';
import {
  API_HOURS,
  allowedFields,
  allowedOnly,
  buildRequest,
  canLookup,
  hasOptions,
  createSearch,
  endLimit,
  getDeals,
  getMeta,
  getPlaces,
  getRouteHistory,
  getRouteSample,
  getSearch,
  lookupShared,
  searchedAt,
  setCaller,
  versionOf,
  type Caller,
  type Meta,
} from '../src/scripts/ffly-api';

const trip = {
  start: 'WAW',
  ends: ['VNO'],
  cities: ['MAD', 'AMS'],
  dateFrom: '2026-11-01',
  dateTo: '2026-11-08',
  minNights: 2,
  maxNights: 4,
};

describe('buildRequest', () => {
  it('sends only the trip, never priority, filters or schedule', () => {
    const request = buildRequest(trip, 'id-1');
    expect(request).toEqual({
      start: 'WAW',
      ends: ['VNO'],
      cities: ['MAD', 'AMS'],
      date_from: '2026-11-01',
      date_to: '2026-11-08',
      min_nights: 2,
      max_nights: 4,
      client_request_id: 'id-1',
    });
    for (const key of ['priority', 'max_stops_per_leg', 'max_stops_total', 'schedule', 'excluded', 'pinned']) {
      expect(request).not.toHaveProperty(key);
    }
  });

  it('sends every place to finish in order, or the start when there is none', () => {
    expect(buildRequest({ ...trip, ends: ['VNO', 'FCO'] }, 'a').ends).toEqual(['VNO', 'FCO']);
    expect(buildRequest({ ...trip, ends: [] }, 'a').ends).toEqual(['WAW']);
  });

  it('copies the lists, so a later edit of the form cannot change a sent request', () => {
    const ends = ['VNO'];
    const request = buildRequest({ ...trip, ends }, 'a');
    ends.push('FCO');
    expect(request.ends).toEqual(['VNO']);
  });
});

describe('the request options (spec 015)', () => {
  const options = {
    optional: ['AMS'],
    pinned: [{ city: 'MAD', date_from: '2026-11-03' }],
    max_stops_per_leg: 0,
    schedule: { short_from: '07:00', short_to: '21:00' },
    priority: 'price',
    travellers: { adults: 2, children: 1, infants: 0 },
  };
  const everything = new Set(allowedFields({ tier_limits: { max_cities: 4, searches_per_day: 5, app_only_fields: [] } }, true));

  it('sends an option only when it is set and allowed, so a default search is the request of before', () => {
    expect(JSON.stringify(buildRequest({ ...trip, options: {} }, 'id-1', everything))).toBe(JSON.stringify(buildRequest(trip, 'id-1')));
    const travellersOnly = buildRequest({ ...trip, options }, 'id-1', new Set(['travellers'] as const));
    expect(travellersOnly).toEqual({ ...buildRequest(trip, 'id-1'), travellers: options.travellers });
    const defaults = { travellers: { adults: 1, children: 0, infants: 0 }, optional: [], schedule: API_HOURS };
    expect(JSON.stringify(buildRequest({ ...trip, options: defaults }, 'id-1', everything))).toBe(JSON.stringify(buildRequest(trip, 'id-1')));
    expect(buildRequest({ ...trip, options }, 'id-1', everything)).toMatchObject(options);
  });

  it('drops from a request made earlier every option the API refuses now, and nothing else', () => {
    const earlier = buildRequest({ ...trip, options }, 'id-1', everything);
    const now = allowedOnly(earlier, new Set(['travellers'] as const));
    expect(now).toEqual(buildRequest({ ...trip, options }, 'id-1', new Set(['travellers'] as const)));
    expect(allowedOnly(earlier, everything)).toBe(earlier);
  });

  it('keeps client_request_id last and copies the options deeply', () => {
    const pinned = [{ city: 'MAD', date_from: '2026-11-03' }];
    const request = buildRequest({ ...trip, options: { pinned } }, 'z', everything);
    pinned[0].city = 'AMS';
    expect(request.pinned).toEqual([{ city: 'MAD', date_from: '2026-11-03' }]);
    expect(Object.keys(request).at(-1)).toBe('client_request_id');
  });

  it('allows travellers on 1.11 and the other options only with CONTRACT_1_12 and an empty app-only list', () => {
    const live = { tier_limits: { max_cities: 4, searches_per_day: 5, app_only_fields: ['excluded', 'pinned', 'max_stops_per_leg', 'max_stops_total', 'schedule', 'optional', 'airports', 'priority'] } };
    expect([...allowedFields(live, false)]).toEqual(['travellers']);
    expect([...allowedFields(live, true)]).toEqual(['travellers']);
    expect(allowedFields({ tier_limits: { ...live.tier_limits, app_only_fields: [] } }, false)).toEqual(new Set(['travellers']));
    expect(everything.size).toBe(9);
    expect(allowedFields({ tier_limits: { max_cities: 4, searches_per_day: 5 } }, true).size).toBe(0);
    expect(allowedFields({ tier_limits: { ...live.tier_limits, app_only_fields: [] } }, true, new Set(['schedule'])).has('schedule')).toBe(false);
  });
});

describe('endLimit', () => {
  const meta = (tierEnds: number | undefined, maxEnds = 3) =>
    ({
      limits: { max_cities: 8, max_ends: maxEnds, max_nights: 14, max_window_days: 42 },
      tier_limits: { max_cities: 4, searches_per_day: 1, ...(tierEnds === undefined ? {} : { max_ends: tierEnds }) },
    }) as Meta;

  it('takes the tier cap, never above the product cap', () => {
    expect(endLimit(meta(1))).toBe(1);
    expect(endLimit(meta(2))).toBe(2);
    expect(endLimit(meta(5))).toBe(3);
  });

  it('is 1 when an older API does not say', () => {
    expect(endLimit(meta(undefined))).toBe(1);
  });
});

describe('createSearch outcomes', () => {
  afterEach(() => vi.unstubAllGlobals());

  const reply = (status: number, body: object) =>
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));

  it('maps 503 web_unavailable apart from a busy queue', async () => {
    reply(503, { reason: 'web_unavailable' });
    expect(await createSearch(buildRequest(trip, 'a'))).toEqual({ kind: 'web_unavailable' });
    reply(503, { detail: 'queue full' });
    expect(await createSearch(buildRequest(trip, 'b'))).toEqual({ kind: 'busy' });
  });

  it('maps 422 app_only apart from invalid input, with the field the API refused', async () => {
    reply(422, { reason: 'app_only', field: 'schedule' });
    expect(await createSearch(buildRequest(trip, 'a'))).toEqual({ kind: 'app_only', field: 'schedule' });
    reply(422, { reason: 'app_only' });
    expect(await createSearch(buildRequest(trip, 'a'))).toEqual({ kind: 'app_only' });
    reply(422, { detail: [] });
    expect(await createSearch(buildRequest(trip, 'b'))).toEqual({ kind: 'invalid' });
  });

  it('returns the created id', async () => {
    reply(202, { id: 'job-1' });
    expect(await createSearch(buildRequest(trip, 'a'))).toEqual({ kind: 'created', id: 'job-1' });
  });
});

describe('getDeals', () => {
  afterEach(() => vi.unstubAllGlobals());

  const query = { origins: ['BER', 'LON'], trip: 'round_trip', tierMin: 'super' } as const;
  const reply = (status: number, body: object) => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(body), { status }));
    vi.stubGlobal('fetch', fetch);
    return fetch;
  };

  it('asks for the cities with no header, and names a tier only above the default', async () => {
    const fetch = reply(200, { deals: [], locked_count: 2 });
    expect(await getDeals(query)).toEqual({ kind: 'ok', view: { deals: [], locked_count: 2 } });
    await getDeals({ ...query, tierMin: 'good' });
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      `${FFLY_API_BASE}/deals?origins=BER,LON&trip=round_trip&tier_min=super`,
      `${FFLY_API_BASE}/deals?origins=BER,LON&trip=round_trip`,
    ]);
    expect([...new Headers(fetch.mock.calls[0][1]?.headers).keys()]).toEqual([]);
  });

  it('names destinations only when the page has one (spec 035)', async () => {
    const fetch = reply(200, { deals: [], locked_count: 0 });
    await getDeals({ ...query, destinations: ['DPS'] });
    await getDeals({ ...query, destinations: [] });
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      `${FFLY_API_BASE}/deals?origins=BER,LON&destinations=DPS&trip=round_trip&tier_min=super`,
      `${FFLY_API_BASE}/deals?origins=BER,LON&trip=round_trip&tier_min=super`,
    ]);
  });

  it('asks for the best few only when given a limit (bug 482)', async () => {
    const fetch = reply(200, { deals: [], locked_count: 0, total: 0 });
    await getDeals({ ...query, limit: 100 });
    await getDeals(query);
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      `${FFLY_API_BASE}/deals?origins=BER,LON&trip=round_trip&tier_min=super&limit=100`,
      `${FFLY_API_BASE}/deals?origins=BER,LON&trip=round_trip&tier_min=super`,
    ]);
  });

  it('tells an unknown city from an outage or an answer of another shape', async () => {
    reply(422, {});
    expect(await getDeals(query)).toEqual({ kind: 'unknown' });
    reply(503, {});
    expect(await getDeals(query)).toEqual({ kind: 'error' });
    reply(200, { deals: 'none' });
    expect(await getDeals(query)).toEqual({ kind: 'error' });
  });
});

describe('lookupShared', () => {
  afterEach(() => vi.unstubAllGlobals());

  const request = buildRequest(trip, 'id-1');
  const view = { id: 'job-1', status: 'done', done: 3, total: 3, eta_s: null, routes: [], updated: 1791194400 };
  const stub = (impl: () => Promise<Response>) => {
    const fetch = vi.fn(impl);
    vi.stubGlobal('fetch', fetch);
    return fetch;
  };

  it('asks for the trip anonymously, lists comma-separated, and returns a hit', async () => {
    const fetch = stub(async () => new Response(JSON.stringify(view), { status: 200 }));
    expect(await lookupShared(request)).toEqual({ kind: 'hit', view });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(
      `${FFLY_API_BASE}/searches/shared?start=WAW&ends=VNO&cities=MAD,AMS&date_from=2026-11-01&date_to=2026-11-08&min_nights=2&max_nights=4`,
    );
    await lookupShared(buildRequest({ ...trip, ends: ['VNO', 'FCO'] }, 'id-1'));
    expect((fetch.mock.calls[1] as unknown as [string])[0]).toContain('&ends=VNO,FCO&');
    expect(init.headers ?? {}).toEqual({});
  });

  it('returns an identical search still running as a hit, to poll by its id', async () => {
    const running = { ...view, status: 'fetching', updated: null };
    stub(async () => new Response(JSON.stringify(running), { status: 200 }));
    expect(await lookupShared(request)).toEqual({ kind: 'hit', view: running });
  });

  it('is a miss on 404, 405, 422, a failed or malformed body, and on any network or CORS failure', async () => {
    for (const status of [404, 405, 422, 500]) {
      stub(async () => new Response('{}', { status }));
      expect(await lookupShared(request)).toEqual({ kind: 'miss' });
    }
    for (const body of [{ ...view, status: 'failed' }, { ...view, id: undefined }, { ...view, routes: undefined }]) {
      stub(async () => new Response(JSON.stringify(body), { status: 200 }));
      expect(await lookupShared(request)).toEqual({ kind: 'miss' });
    }
    stub(async () => new Response('not json', { status: 200 }));
    expect(await lookupShared(request)).toEqual({ kind: 'miss' });
    stub(async () => {
      throw new TypeError('Failed to fetch');
    });
    expect(await lookupShared(request)).toEqual({ kind: 'miss' });
  });
});

describe('canLookup', () => {
  it('looks up only trips that start today or later', () => {
    const request = buildRequest(trip, 'id-1');
    expect(canLookup(request, '2026-10-31')).toBe(true);
    expect(canLookup(request, '2026-11-01')).toBe(true);
    expect(canLookup(request, '2026-11-02')).toBe(false);
  });

  it('never looks up a trip with options: the lookup names the trip alone, and would open its plain search', () => {
    const party = { ...buildRequest(trip, 'id-1'), travellers: { adults: 2, children: 0, infants: 0 } };
    expect(hasOptions(party)).toBe(true);
    expect(canLookup(party, '2026-10-31')).toBe(false);
    expect(hasOptions({ ...party, travellers: { adults: 1, children: 0, infants: 0 }, optional: [] })).toBe(false);
  });
});

describe('searchedAt', () => {
  it('reads the view’s updated time as the contract’s epoch seconds', () => {
    expect(searchedAt({ updated: 1791236677.38 })?.toISOString()).toBe('2026-10-05T21:44:37.380Z');
  });
  it('is undefined when updated is absent or not a time', () => {
    expect(searchedAt({ updated: null })).toBeUndefined();
    expect(searchedAt({})).toBeUndefined();
    expect(searchedAt({ updated: Number.NaN })).toBeUndefined();
  });
});

describe('getPlaces', () => {
  afterEach(() => vi.unstubAllGlobals());

  const places = [{ code: 'WAR', name: 'Warsaw', top: true, names: { de: 'Warschau' } }];
  const stub = (response: () => Response) => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => response());
    vi.stubGlobal('fetch', fetch);
    return fetch;
  };
  const sentHeaders = (fetch: ReturnType<typeof stub>) => fetch.mock.calls[0][1]?.headers as Record<string, string>;

  it('asks conditionally on the version it holds, quoted as an ETag', async () => {
    const fetch = stub(() => new Response(null, { status: 304 }));
    expect(await getPlaces('abc')).toEqual({ kind: 'same' });
    expect(fetch.mock.calls[0][0]).toBe(`${FFLY_API_BASE}/places`);
    expect(sentHeaders(fetch)['If-None-Match']).toBe('"abc"');
    expect(Object.keys(sentHeaders(fetch))).toEqual(['If-None-Match']);
  });

  it('asks unconditionally with no version', async () => {
    const fetch = stub(() => new Response(JSON.stringify({ places }), { status: 200 }));
    await getPlaces();
    expect(sentHeaders(fetch)).not.toHaveProperty('If-None-Match');
  });

  it('returns the places and the version from the ETag', async () => {
    stub(() => new Response(JSON.stringify({ places }), { status: 200, headers: { ETag: '"v7"' } }));
    expect(await getPlaces('v6')).toEqual({ kind: 'fresh', version: 'v7', places });
  });

  it('rejects an error status or a body without places', async () => {
    stub(() => new Response('{}', { status: 404 }));
    await expect(getPlaces()).rejects.toThrow();
    stub(() => new Response('{}', { status: 200 }));
    await expect(getPlaces()).rejects.toThrow();
  });
});

describe('versionOf', () => {
  it('strips the quotes and a weak prefix, and has nothing for no ETag', () => {
    expect(versionOf('"abc"')).toBe('abc');
    expect(versionOf('W/"abc"')).toBe('abc');
    expect(versionOf(null)).toBeUndefined();
    expect(versionOf('""')).toBeUndefined();
  });
});

// The API's default channel is web, so the page sends no custom header: a GET with none is a simple CORS request,
// answered without a preflight round trip.
describe('request headers', () => {
  afterEach(() => vi.unstubAllGlobals());

  const view = { id: 'job-1', status: 'done', done: 3, total: 3, eta_s: null, routes: [] };
  const sent = async (call: () => Promise<unknown>, body: object = view, status = 200) => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => new Response(status === 304 ? null : JSON.stringify(body), { status }));
    vi.stubGlobal('fetch', fetch);
    await call();
    return new Headers(fetch.mock.calls[0][1]?.headers);
  };
  const names = (headers: Headers) => [...headers.keys()];

  it('sends no header on GET /meta, /searches/{id} and /searches/shared', async () => {
    expect(names(await sent(getMeta))).toEqual([]);
    expect(names(await sent(() => getSearch('job-1')))).toEqual([]);
    expect(names(await sent(() => lookupShared(buildRequest(trip, 'a'))))).toEqual([]);
  });

  it('asks /meta without the place list, and with no header', async () => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => new Response('{}'));
    vi.stubGlobal('fetch', fetch);
    await getMeta();
    expect(fetch.mock.calls[0][0]).toBe(`${FFLY_API_BASE}/meta?places=false`);
    expect(names(new Headers(fetch.mock.calls[0][1]?.headers))).toEqual([]);
  });

  it('sends only If-None-Match on GET /places, and nothing without a version', async () => {
    const places = { places: [] };
    expect(names(await sent(() => getPlaces('v1'), places, 304))).toEqual(['if-none-match']);
    expect(names(await sent(() => getPlaces(), places))).toEqual([]);
  });

  it('sends only the JSON content type on POST /searches, never X-Platform or X-Client-Id', async () => {
    const headers = await sent(() => createSearch(buildRequest(trip, 'a')), { id: 'job-1' }, 202);
    expect(names(headers)).toEqual(['content-type']);
    expect(headers.get('content-type')).toBe('application/json');
  });
});

describe('the caller (spec 014)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    setCaller(undefined);
  });

  const meta = { currency: 'EUR' };
  const headersOf = (fetch: ReturnType<typeof vi.fn>, i: number) => ((fetch.mock.calls[i] as [string, RequestInit])[1].headers ?? {}) as Record<string, string>;
  const caller = (tokens: (string | undefined)[]): Caller & { rejected: ReturnType<typeof vi.fn> } => {
    let token = tokens.shift();
    return {
      headers: async () => (token ? { Authorization: `Bearer ${token}` } : {}),
      rejected: vi.fn(async () => void (token = tokens.shift())),
    };
  };
  const replies = (...statuses: number[]) => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(meta), { status: statuses.shift() ?? 200 }));
    vi.stubGlobal('fetch', fetch);
    return fetch;
  };

  it('sends no header while signed out, so a GET needs no preflight', async () => {
    const fetch = replies(200);
    setCaller(caller([undefined]));
    await getMeta();
    expect(headersOf(fetch, 0)).toEqual({});
  });

  it('refreshes once on a 401, then signs out and goes on as Free: three calls at most', async () => {
    const fetch = replies(401, 401, 200);
    const signedIn = caller(['t1', 't2', undefined]);
    setCaller(signedIn);
    expect(await getMeta()).toEqual(meta);
    expect([0, 1, 2].map((i) => headersOf(fetch, i).Authorization)).toEqual(['Bearer t1', 'Bearer t2', undefined]);
    expect(signedIn.rejected.mock.calls).toEqual([[false], [true]]);
  });

  it('never sends the account to the shared lookup', async () => {
    const fetch = replies(404);
    setCaller(caller(['t1']));
    await lookupShared(buildRequest(trip, 'id-1'));
    expect(headersOf(fetch, 0)).toEqual({});
  });

  it('asks a route history with the account, but never the public sample', async () => {
    const fetch = replies(404, 404);
    setCaller(caller(['t1']));
    await getRouteHistory({ origin: 'WAR', dest: 'BCN', trip: 'one_way', range: '3m' });
    await getRouteSample('WAR');
    expect(headersOf(fetch, 0)).toEqual({ Authorization: 'Bearer t1' });
    expect(headersOf(fetch, 1)).toEqual({});
  });
});

describe('price history (1.24.0)', () => {
  afterEach(() => vi.unstubAllGlobals());

  const reply = (status: number, body: unknown) => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(body), { status }));
    vi.stubGlobal('fetch', fetch);
    return fetch;
  };
  const query = { origin: 'WAR', dest: 'ROM', trip: 'one_way', range: '1y' } as const;

  it('asks anonymously with no header, so the GET stays simple', async () => {
    const fetch = reply(200, { origin: 'WAR', dest: 'ROM', current_eur: 44, points: [], averages: null, locked: false });
    expect(await getRouteHistory(query)).toMatchObject({ current_eur: 44 });
    expect(await getRouteSample('WAR')).toBe('ROM');
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      `${FFLY_API_BASE}/routes/WAR/ROM/history?trip=one_way&range=1y`,
      `${FFLY_API_BASE}/routes/WAR/sample`,
    ]);
    for (const [, init] of fetch.mock.calls) expect([...new Headers(init?.headers).keys()]).toEqual([]);
  });

  it('asks for a departure month when given one (bug 012)', async () => {
    const fetch = reply(200, { origin: 'WAR', dest: 'ROM', current_eur: 44, points: [], averages: null, locked: false });
    await getRouteHistory({ ...query, month: '2026-06' });
    expect(fetch.mock.calls[0][0]).toBe(`${FFLY_API_BASE}/routes/WAR/ROM/history?trip=one_way&range=1y&month=2026-06`);
  });

  it('treats no history, an outage or another shape as nothing to show', async () => {
    reply(404, { detail: 'No history for this route yet' });
    expect(await getRouteSample('WAR')).toBeUndefined();
    expect(await getRouteHistory(query)).toBeUndefined();
    reply(503, { detail: 'Fare history unavailable' });
    expect(await getRouteHistory(query)).toBeUndefined();
    reply(200, { locked: false, points: [{ at: '2026-12-03', low_eur: '44' }], current_eur: 44, averages: null });
    expect(await getRouteHistory(query)).toBeUndefined();
  });
});
