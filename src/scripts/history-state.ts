import { HISTORY } from '../app';
import type { AverageKey, HistoryRange, Leg, RouteHistory } from './ffly-api';

// The price-history chart's numbers, DOM-free (src/scripts/history-chart.ts draws them).

// `u`: the departure month's usual price at that check (ffly API 1.25.0), null where the API has none.
export interface ChartPoint {
  t: number;
  v: number;
  u?: number | null;
}

export const DAY_MS = 86_400_000;

// A locked answer carries no data, and an open one without points has nothing to draw.
export const isOpen = (history: RouteHistory | undefined): history is RouteHistory => !!history && !history.locked && history.points.length > 0;
const dayOf = (t: number) => Math.floor(t / DAY_MS);
const isPrice = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0;

export const everyCheck = (range: HistoryRange) => (HISTORY.everyCheck as readonly string[]).includes(range);

// Each day's lowest check and latest usual price, drawn at noon, except today: its point is the latest check, so the
// line ends on today's fare.
export function dailyLows(points: readonly ChartPoint[]): ChartPoint[] {
  const days = new Map<number, ChartPoint>();
  for (const { t, v, u } of points) {
    const day = dayOf(t);
    const seen = days.get(day);
    days.set(day, { t: day * DAY_MS + DAY_MS / 2, v: Math.min(seen?.v ?? Infinity, v), u: u ?? seen?.u });
  }
  const lows = [...days.values()];
  const last = points.at(-1);
  const today = lows.at(-1);
  if (last && today) lows[lows.length - 1] = { ...today, t: Math.min(today.t, last.t), v: last.v };
  return lows;
}

// The answer's points in time order; today's fare, when the answer has one, is the line's last value.
export function chartLine(history: Pick<RouteHistory, 'points' | 'current_eur'>, range: HistoryRange): ChartPoint[] {
  const points = history.points
    // A malformed or non-positive usual price only drops that line: the lowest fare still draws.
    .map(({ at, low_eur, usual_eur }) => ({ t: Date.parse(at), v: low_eur, u: isPrice(usual_eur) ? usual_eur : null }))
    .filter(({ t, v }) => Number.isFinite(t) && Number.isFinite(v))
    .sort((a, b) => a.t - b.t);
  const line = everyCheck(range) ? points : dailyLows(points);
  if (history.current_eur !== null && line.length) line[line.length - 1] = { ...line.at(-1)!, v: history.current_eur };
  return line;
}

export interface RangeLine {
  points: ChartPoint[];
  start: number;
  end: number;
}

// The range on screen: it ends now (or on a later check) and spans the range's days, whatever the answer holds before.
export function rangeLine(history: Pick<RouteHistory, 'points' | 'current_eur'>, range: HistoryRange, now: number): RangeLine {
  const line = chartLine(history, range);
  const end = Math.max(now, line.at(-1)?.t ?? now);
  const start = end - HISTORY.days[range] * DAY_MS;
  return { points: line.filter(({ t }) => t >= start), start, end };
}

export const averageOf = (history: Pick<RouteHistory, 'averages'>, key: AverageKey) => history.averages?.[key] ?? null;
export const rangeAverage = (history: Pick<RouteHistory, 'averages'>, range: HistoryRange) => averageOf(history, HISTORY.average[range]);

export const rangesWithAverage = (history: Pick<RouteHistory, 'averages'>): HistoryRange[] =>
  HISTORY.ranges.filter((range) => rangeAverage(history, range) !== null);

// The range kept across a trip switch while it still has an average; else HISTORY.opening's first with one.
export function openingRange(history: Pick<RouteHistory, 'averages'>, kept?: HistoryRange): HistoryRange {
  const usable = rangesWithAverage(history);
  if (kept && usable.includes(kept)) return kept;
  return HISTORY.opening.find((range) => usable.includes(range)) ?? HISTORY.defaultRange;
}

export const headlineKey = (history: Pick<RouteHistory, 'averages'>): AverageKey | undefined =>
  HISTORY.headline.find((key) => averageOf(history, key) !== null);

export type Relation = 'below' | 'above' | 'same';

export function compare(now: number, average: number): { relation: Relation; pct: number } {
  const pct = Math.round((Math.abs(average - now) / average) * 100);
  if (pct === 0) return { relation: 'same', pct };
  return { relation: now < average ? 'below' : 'above', pct };
}

// Gridlines on round fares: the smallest step that spans the line, padded an eighth of a step, in at most maxGridSteps.
export function fareScale(values: readonly number[]): { lo: number; hi: number; step: number } {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const bounds = (step: number) => ({
    lo: Math.max(0, Math.floor((min - step / 8) / step) * step),
    hi: Math.ceil((max + step / 8) / step) * step,
  });
  const fits = (step: number) => {
    const { lo, hi } = bounds(step);
    return (hi - lo) / step <= HISTORY.maxGridSteps;
  };
  const step = HISTORY.steps.find(fits) ?? HISTORY.steps.at(-1)!;
  return { ...bounds(step), step };
}

// The usual price as lines of their own, broken wherever a point has none.
export function usualRuns(points: readonly ChartPoint[]): ChartPoint[][] {
  const runs: ChartPoint[][] = [];
  let run: ChartPoint[] = [];
  for (const { t, u } of points) {
    if (u == null) {
      if (run.length) runs.push(run);
      run = [];
    } else run.push({ t, v: u });
  }
  if (run.length) runs.push(run);
  return runs;
}

// The last usual price drawn, even when the latest check has none.
export const latestUsual = (points: readonly ChartPoint[]) => usualRuns(points).at(-1)?.at(-1)?.v ?? null;

// The y axis spans the lowest fare, the usual price and the range's average.
export const chartScale = (points: readonly ChartPoint[], average: number | null) =>
  fareScale([...points.map(({ v }) => v), ...usualRuns(points).flat().map(({ v }) => v), ...(average === null ? [] : [average])]);

// Weekly ticks over a month, the first of each month over 3 months and every other month over a year.
export function timeTicks(range: HistoryRange, start: number, end: number): number[] {
  if (range === '1m') return Array.from({ length: 5 }, (_, i) => end - (28 - i * 7) * DAY_MS);
  const every = range === '3m' ? 1 : 2;
  const first = new Date(start);
  const ticks: number[] = [];
  for (let m = 1; ; m += every) {
    const t = Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + m, 1);
    if (t > end) return ticks;
    ticks.push(t);
  }
}

export function nearest(points: readonly ChartPoint[], t: number): ChartPoint {
  return points.reduce((best, point) => (Math.abs(point.t - t) < Math.abs(best.t - t) ? point : best));
}

// The board's small line: the last spark.days of daily lows, scaled into its box; undefined with fewer than two.
export function sparkPath(history: Pick<RouteHistory, 'points' | 'current_eur'>, now: number) {
  const { width: w, height: h, days } = HISTORY.spark;
  const line = chartLine(history, '3m').filter(({ t }) => t > now - days * DAY_MS);
  if (line.length < 2) return undefined;
  const values = line.map(({ v }) => v);
  const lo = Math.min(...values);
  const span = Math.max(...values) - lo || 1;
  const t0 = line[0].t;
  const tSpan = line.at(-1)!.t - t0 || 1;
  const x = (t: number) => 2 + ((t - t0) / tSpan) * (w - 4);
  const y = (v: number) => h - 3 - ((v - lo) / span) * (h - 6);
  const d = line.map(({ t, v }, i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const end = line.at(-1)!;
  return { d, end: { x: x(end.t), y: y(end.v) } };
}

export interface HistoryRoute {
  origin: string;
  dest: string;
}

export const monthOf = (day: string | null | undefined) => day?.slice(0, 7);

export const sameRoute = (a: HistoryRoute | undefined, b: HistoryRoute) => a?.origin === b.origin && a.dest === b.dest;

// A board row's History cell: Pro sees each route's own line; Free sees the open route's, and a locked shape elsewhere.
export type HistoryCell = 'open' | 'own' | 'locked';
export const historyCell = (row: HistoryRoute, open: HistoryRoute | undefined, pro: boolean): HistoryCell =>
  pro ? 'own' : sameRoute(open, row) ? 'open' : 'locked';

// A search result's flight charts its places' route (the deals board's and the sample's codes), never its airports.
export const legRoute = (leg: Pick<Leg, 'from_place' | 'to_place'>): HistoryRoute => ({ origin: leg.from_place, dest: leg.to_place });

// The origin's open route of the day, when it has one.
export const sampleRoute = (origin: string, dest: string | undefined): HistoryRoute | undefined => (dest ? { origin, dest } : undefined);
