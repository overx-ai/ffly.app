import { describe, expect, it } from 'vitest';
import type { RouteHistory } from '../src/scripts/ffly-api';
import { chartLine, compare, dailyLows, fareScale, headlineKey, historyCell, sparkPath, timeTicks } from '../src/scripts/history-state';

const at = (iso: string) => Date.parse(iso);
const history = (points: [string, number][], over: Partial<RouteHistory> = {}): RouteHistory => ({
  origin: 'WAR',
  dest: 'ROM',
  trip: 'one_way',
  month: null,
  as_of: '2026-12-03',
  current_eur: points.at(-1)?.[1] ?? null,
  points: points.map(([iso, low]) => ({ at: iso, low_eur: low })),
  averages: { m1: 50, m3: null, y1: null },
  locked: false,
  ...over,
});

describe('the line', () => {
  it('draws each day at its lowest check, but ends on the latest one', () => {
    const checks = [
      { t: at('2026-12-01T00:00:00Z'), v: 60 },
      { t: at('2026-12-01T06:00:00Z'), v: 52 },
      { t: at('2026-12-02T00:00:00Z'), v: 40 },
      { t: at('2026-12-02T06:00:00Z'), v: 47 },
    ];
    expect(dailyLows(checks)).toEqual([
      { t: at('2026-12-01T12:00:00Z'), v: 52 },
      { t: at('2026-12-02T06:00:00Z'), v: 47 },
    ]);
  });

  it('keeps every check over a month, in time order, and ends on the current fare', () => {
    const line = chartLine(history([['2026-12-02T06:00:00Z', 47], ['2026-12-01T00:00:00Z', 60]], { current_eur: 45 }), '1m');
    expect(line.map(({ v }) => v)).toEqual([60, 45]);
  });

  it('needs two days for a sparkline', () => {
    expect(sparkPath(history([['2026-12-02T00:00:00Z', 47]]), at('2026-12-03T00:00:00Z'))).toBeUndefined();
    expect(sparkPath(history([['2026-12-01T00:00:00Z', 60], ['2026-12-02T00:00:00Z', 47]]), at('2026-12-03T00:00:00Z'))?.d).toMatch(/^M.*L/);
  });
});

describe('the comparison', () => {
  it('rounds to a whole percent and calls a tie level', () => {
    expect(compare(44, 54)).toEqual({ relation: 'below', pct: 19 });
    expect(compare(60, 50)).toEqual({ relation: 'above', pct: 20 });
    expect(compare(50.2, 50)).toEqual({ relation: 'same', pct: 0 });
  });

  it('leads with the 3-month average, else the first one that has data', () => {
    expect(headlineKey(history([], { averages: { m1: 50, m3: 54, y1: null } }))).toBe('m3');
    expect(headlineKey(history([]))).toBe('m1');
    expect(headlineKey(history([], { averages: null }))).toBeUndefined();
  });
});

describe('the axes', () => {
  it('grids round fares around the line in a handful of steps', () => {
    expect(fareScale([42, 61, 54])).toEqual({ lo: 40, hi: 70, step: 10 });
    expect(fareScale([310, 890])).toEqual({ lo: 200, hi: 1000, step: 200 });
    expect(fareScale([44, 44])).toEqual({ lo: 40, hi: 45, step: 5 });
  });

  it('ticks a month by week and a year every other month', () => {
    const end = at('2026-12-03T12:00:00Z');
    expect(timeTicks('1m', end - 30 * 86_400_000, end)).toHaveLength(5);
    expect(timeTicks('1y', end - 365 * 86_400_000, end).map((t) => new Date(t).getUTCMonth())).toEqual([0, 2, 4, 6, 8, 10]);
  });
});

describe('a board row', () => {
  const open = { origin: 'WAR', dest: 'ROM' };
  it('opens only the route of the day for Free, and every route for Pro', () => {
    expect(historyCell({ origin: 'WAR', dest: 'ROM' }, open, false)).toBe('open');
    expect(historyCell({ origin: 'WAR', dest: 'BCN' }, open, false)).toBe('locked');
    expect(historyCell({ origin: 'WAR', dest: 'BCN' }, open, true)).toBe('own');
  });
});
