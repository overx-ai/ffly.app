import { describe, expect, it } from 'vitest';
import type { RouteHistory } from '../src/scripts/ffly-api';
import { chartLine, chartScale, compare, dailyLows, fareScale, headlineKey, historyCell, latestUsual, monthOf, openingRange, rangeLine, rangesWithAverage, sparkPath, timeTicks, usualRuns } from '../src/scripts/history-state';

const at = (iso: string) => Date.parse(iso);
const history = (points: [string, number, (number | null)?][], over: Partial<RouteHistory> = {}): RouteHistory => ({
  origin: 'WAR',
  dest: 'ROM',
  trip: 'one_way',
  month: null,
  as_of: '2026-12-03',
  current_eur: points.at(-1)?.[1] ?? null,
  points: points.map(([iso, low, usual]) => ({ at: iso, low_eur: low, usual_eur: usual ?? null })),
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

describe('the usual price', () => {
  it('draws one line where the points carry it, and none when every point is null', () => {
    const usual = history([['2026-12-01T00:00:00Z', 60, 80], ['2026-12-01T06:00:00Z', 52, 82]]);
    expect(usualRuns(chartLine(usual, '1m')).map((run) => run.map(({ v }) => v))).toEqual([[80, 82]]);
    expect(usualRuns(chartLine(history([['2026-12-01T00:00:00Z', 60], ['2026-12-02T00:00:00Z', 52]]), '1m'))).toEqual([]);
  });

  it('breaks the line at a check without one, and the summary keeps the last one drawn', () => {
    const gap = history([
      ['2026-12-01T00:00:00Z', 60, 80],
      ['2026-12-01T06:00:00Z', 52, 81],
      ['2026-12-01T12:00:00Z', 55, null],
      ['2026-12-01T18:00:00Z', 50, 79],
      ['2026-12-01T21:00:00Z', 49, 0],
    ]);
    const line = chartLine(gap, '1m');
    expect(usualRuns(line).map((run) => run.map(({ v }) => v))).toEqual([[80, 81], [79]]);
    expect(latestUsual(line)).toBe(79);
  });

  it("keeps each day's latest usual price beside its lowest fare", () => {
    const days = history([['2026-12-01T00:00:00Z', 60, 80], ['2026-12-01T06:00:00Z', 52, 84], ['2026-12-02T00:00:00Z', 47, null]]);
    expect(chartLine(days, '3m').map(({ v, u }) => [v, u ?? null])).toEqual([[52, 84], [47, null]]);
  });

  it('draws no usual line, and the footnote names none, when its points are older than the range', () => {
    const old = history([['2026-10-01T00:00:00Z', 60, 80], ['2026-11-20T00:00:00Z', 52, null], ['2026-12-02T00:00:00Z', 50, null]]);
    const { points } = rangeLine(old, '1m', at('2026-12-03T00:00:00Z'));
    expect(points.map(({ v }) => v)).toEqual([52, 50]);
    expect(usualRuns(points)).toEqual([]);
  });

  it('scales the fares to cover the usual line and the average', () => {
    const line = chartLine(history([['2026-12-01T00:00:00Z', 15, 38], ['2026-12-02T00:00:00Z', 13, 41]]), '3m');
    expect(chartScale(line, null)).toMatchObject({ lo: 10, hi: 50 });
    expect(chartScale(line, 60).hi).toBeGreaterThanOrEqual(60);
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

describe('the opening range (bug 007, the app\'s spec 063 rule)', () => {
  const averages = (m1: number | null, m3: number | null, y1: number | null) => ({ averages: { m1, m3, y1 } });
  it('keeps the picked range while it has an average, else falls back', () => {
    expect(openingRange(averages(50, 60, null), '1m')).toBe('1m');
    expect(openingRange(averages(null, 60, null), '1m')).toBe('3m');
  });

  it('opens at 3M when it has an average, else at the longest range with one, else at 3M', () => {
    expect(openingRange(averages(50, 60, 70))).toBe('3m');
    expect(openingRange(averages(50, null, 70))).toBe('1y');
    expect(openingRange(averages(50, null, null))).toBe('1m');
    expect(openingRange(averages(null, null, null))).toBe('3m');
    expect(openingRange({ averages: null }, '1y')).toBe('3m');
  });

  it('offers only the ranges that have an average', () => {
    expect(rangesWithAverage(averages(50, null, null))).toEqual(['1m']);
    expect(rangesWithAverage(averages(50, 60, 70))).toEqual(['1m', '3m', '1y']);
    expect(rangesWithAverage({ averages: null })).toEqual([]);
  });
});

describe('the departure month (bug 012)', () => {
  it('is the day\'s YYYY-MM', () => {
    expect(monthOf('2027-06-05')).toBe('2027-06');
    expect(monthOf(null)).toBeUndefined();
  });
});
