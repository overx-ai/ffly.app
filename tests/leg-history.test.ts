// Spec 024: a search result's flight opens its route's price history. The route it charts, who sees what, and that a
// second open of the same route asks the API nothing.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { forgetHistory, historyOf, sampleOf } from '../src/scripts/history-chart';
import { historyCell, legRoute, sampleRoute } from '../src/scripts/history-state';
import { legKey } from '../src/scripts/leg-history';

const leg = { from_place: 'WAR', to_place: 'LIS', origin: 'WAW', dest: 'LIS', stops: 0, day: '2027-03-12' };

describe('a flight in the results', () => {
  it('charts its places, never its airports', () => {
    expect(legRoute(leg)).toEqual({ origin: 'WAR', dest: 'LIS' });
  });

  it('is open to Free only when it is its origin’s route of the day; Pro sees every route', () => {
    const route = legRoute(leg);
    expect(historyCell(route, sampleRoute('WAR', 'LIS'), false)).toBe('open');
    expect(historyCell(route, sampleRoute('WAR', 'ROM'), false)).toBe('locked');
    expect(historyCell(route, sampleRoute('WAR', undefined), false)).toBe('locked');
    expect(historyCell(route, undefined, true)).toBe('own');
  });

  it('keeps its card open across a redraw of the same result, never on another flight', () => {
    const route = legRoute(leg);
    expect(legKey('route-1-leg-0', route, leg.day)).toBe(legKey('route-1-leg-0', route, '2027-03-12'));
    expect(legKey('route-1-leg-0', route, leg.day)).not.toBe(legKey('route-1-leg-0', route, '2027-03-13'));
    expect(legKey('route-1-leg-0', route, leg.day)).not.toBe(legKey('route-2-leg-0', route, leg.day));
  });
});

describe('reopening a flight', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    forgetHistory();
  });

  const answer = { origin: 'WAR', dest: 'LIS', trip: 'one_way', month: null, as_of: '2026-12-05', current_eur: 58, points: [], averages: null, locked: false };
  const stub = () => {
    const fetch = vi.fn(async (url: string) => new Response(JSON.stringify(url.endsWith('/sample') ? { origin: 'WAR', dest: 'LIS' } : answer), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    return fetch;
  };

  it('asks the history and the day’s open route once per page view', async () => {
    const fetch = stub();
    const route = { ...legRoute(leg), trip: 'one_way' } as const;
    await historyOf(route, '3m');
    await historyOf(route, '3m');
    expect(await sampleOf('WAR')).toBe('LIS');
    expect(await sampleOf('WAR')).toBe('LIS');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('asks again once the plan changed', async () => {
    const fetch = stub();
    const route = { ...legRoute(leg), trip: 'one_way' } as const;
    await historyOf(route, '3m');
    forgetHistory();
    await historyOf(route, '3m');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('asks each departure month of one route on its own (bug 012)', async () => {
    const fetch = stub();
    const route = { ...legRoute(leg), trip: 'one_way' } as const;
    await historyOf({ ...route, month: '2026-12' }, '3m');
    await historyOf({ ...route, month: '2027-06' }, '3m');
    expect(fetch.mock.calls.map(([url]) => new URL(url).searchParams.get('month'))).toEqual(['2026-12', '2027-06']);
  });
});
