import { HISTORY } from '../app';
import type { Dict } from '../i18n';
import { fill } from '../i18n/text';
import { part } from './dom';
import { getRouteHistory, getRouteSample, type AverageKey, type HistoryRange, type RouteHistory, type TripKind } from './ffly-api';
import {
  averageOf,
  chartScale,
  compare,
  everyCheck,
  headlineKey,
  isOpen,
  latestUsual,
  nearest,
  openingRange,
  rangeAverage,
  rangeLine,
  rangesWithAverage,
  sameRoute,
  sparkPath,
  timeTicks,
  usualRuns,
  type ChartPoint,
  type HistoryRoute,
  type RangeLine,
} from './history-state';

// The price-history card (src/components/PriceHistory.astro) and the board's small lines: hand-drawn SVG, text only
// through textContent. Any page can mount the card on a route; it stays hidden unless the API opens that route.

type Text = Dict['history'];

export interface ChartRoute extends HistoryRoute {
  trip: TripKind;
}

// `tick`: a month label's clearance from either edge; `tip`: how near an edge the hover tip's centre may go.
const PAD = { top: 16, right: 8, bottom: 24, plot: 6, tick: 14, tip: 70 };
const RANGE_OF = Object.fromEntries(Object.entries(HISTORY.average).map(([range, key]) => [key, range])) as Record<AverageKey, HistoryRange>;
const SVG = 'http://www.w3.org/2000/svg';

function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, text?: string): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  if (text !== undefined) node.textContent = text;
  return node;
}

function html<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// One answer per route, trip and range for the page view; forgetHistory() drops them when the caller's plan changes.
const answers = new Map<string, Promise<RouteHistory | undefined>>();

export function historyOf(route: ChartRoute, range: HistoryRange): Promise<RouteHistory | undefined> {
  const key = [route.origin, route.dest, route.trip, range].join(' ');
  let answer = answers.get(key);
  if (!answer) {
    answer = getRouteHistory({ ...route, range });
    answers.set(key, answer);
  }
  return answer;
}

export const forgetHistory = () => answers.clear();

// Each origin's open route is the same for every caller all UTC day: asked once per page view.
const samples = new Map<string, Promise<string | undefined>>();

export function sampleOf(origin: string): Promise<string | undefined> {
  let dest = samples.get(origin);
  if (!dest) {
    dest = getRouteSample(origin);
    samples.set(origin, dest);
  }
  return dest;
}

export function drawSpark(box: Element, history: RouteHistory): boolean {
  const path = sparkPath(history, Date.now());
  if (!path) return false;
  const { width, height } = HISTORY.spark;
  const line = svg('svg', { width, height, viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true' });
  line.append(svg('path', { class: 'sl', d: path.d }), svg('circle', { class: 'now-dot', cx: path.end.x.toFixed(1), cy: path.end.y.toFixed(1), r: 3 }));
  box.replaceChildren(line);
  return true;
}

export class HistoryCard {
  private readonly text: Text;
  private readonly money: Intl.NumberFormat;
  private readonly percent: Intl.NumberFormat;
  private readonly day: Intl.DateTimeFormat;
  private readonly time: Intl.DateTimeFormat;
  private readonly month: Intl.DateTimeFormat;
  private readonly first: Intl.DateTimeFormat;
  private readonly chart: HTMLElement;
  private readonly buttons: HTMLButtonElement[];
  private route?: ChartRoute;
  private title = '';
  private summary = '';
  private open = false;
  private range: HistoryRange = HISTORY.defaultRange;
  private usable: HistoryRange[] = [];
  // A range asked for and not drawn yet: a trip switch keeps it. While a show() is pending a pick would draw the
  // route it replaces, so the buttons wait.
  private picking?: HistoryRange;
  private pending = false;
  private shown?: { history: RouteHistory; view: RangeLine };
  private asked = 0;
  private width = 0;

  constructor(
    readonly root: HTMLElement,
    private readonly locale: string,
  ) {
    this.text = JSON.parse(root.dataset.history!) as Text;
    const utc = { timeZone: 'UTC' } as const;
    this.money = new Intl.NumberFormat(locale, { style: 'currency', currency: HISTORY.currency, minimumFractionDigits: 0, maximumFractionDigits: 0 });
    this.percent = new Intl.NumberFormat(locale, { style: 'percent' });
    this.day = new Intl.DateTimeFormat(locale, { ...utc, day: 'numeric', month: 'short' });
    this.time = new Intl.DateTimeFormat(locale, { ...utc, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    this.month = new Intl.DateTimeFormat(locale, { ...utc, month: 'short' });
    this.first = new Intl.DateTimeFormat(locale, { ...utc, day: 'numeric', month: 'short', year: 'numeric' });
    this.chart = part(root, '.chart');
    this.buttons = [...root.querySelectorAll<HTMLButtonElement>('.range button')];
    for (const button of this.buttons) button.addEventListener('click', () => void this.pick(button.dataset.range as HistoryRange));
    new ResizeObserver(() => {
      if (this.shown && this.chart.clientWidth !== this.width) this.draw(this.shown.history, this.shown.view);
    }).observe(this.chart);
  }

  // The route's chart, or a hidden card. `open` marks the route anyone may see today. The same route shown again (a trip
  // switch) keeps its range while that range has an average; the default answer carries every range's average.
  async show(route: ChartRoute, names: { from: string; to: string }, open: boolean): Promise<RouteHistory | undefined> {
    const asked = ++this.asked;
    const kept = sameRoute(this.route, route) ? (this.picking ?? this.range) : undefined;
    this.picking = undefined;
    this.pending = true;
    const fallback = await historyOf(route, HISTORY.defaultRange);
    if (asked !== this.asked) return undefined;
    if (!isOpen(fallback)) {
      this.hide();
      return undefined;
    }
    let range = openingRange(fallback, kept);
    let history = range === HISTORY.defaultRange ? fallback : await historyOf(route, range);
    if (asked !== this.asked) return undefined;
    if (!isOpen(history)) {
      range = HISTORY.defaultRange;
      history = fallback;
    }
    this.pending = false;
    this.usable = rangesWithAverage(fallback);
    this.route = route;
    this.open = open;
    this.title = fill(this.text.route, names);
    part(this.root, '.history-route').textContent = this.title;
    part(this.root, '.kicker-open').hidden = !open;
    this.settle(false);
    this.render(range, history);
    return history;
  }

  hide() {
    this.asked++;
    this.pending = false;
    this.settle(true);
    this.route = undefined;
    this.shown = undefined;
  }

  // A card prerendered loading (PriceHistory `loading`) holds its place until the first answer shows or hides it.
  private settle(hidden: boolean) {
    this.root.hidden = hidden;
    this.root.classList.remove('loading');
    this.root.removeAttribute('aria-busy');
  }

  private async pick(range: HistoryRange) {
    if (!this.route || this.pending || range === this.range || !this.usable.includes(range)) return;
    const asked = ++this.asked;
    this.picking = range;
    const history = await historyOf(this.route, range);
    if (asked !== this.asked) return;
    this.picking = undefined;
    if (isOpen(history)) this.render(range, history);
  }

  private render(range: HistoryRange, history: RouteHistory) {
    this.range = range;
    // One "now" for the caption, the spoken summary and every redraw, so they agree on what the range holds.
    const view = rangeLine(history, range, Date.now());
    this.shown = { history, view };
    for (const button of this.buttons) {
      const on = button.dataset.range === range;
      const off = !on && !this.usable.includes(button.dataset.range as HistoryRange);
      button.setAttribute('aria-pressed', String(on));
      button.disabled = off;
      button.setAttribute('aria-disabled', String(off));
    }
    this.describe(history, view);
    this.draw(history, view);
  }

  private upper(text: string) {
    return text.charAt(0).toLocaleUpperCase(this.locale) + text.slice(1);
  }

  private names(key: AverageKey) {
    const { avg, avgOf } = this.text.ranges[RANGE_OF[key]];
    return { avg, avgOf };
  }

  private versus(history: RouteHistory, key: AverageKey): string | undefined {
    const average = averageOf(history, key);
    if (!average || history.current_eur === null) return undefined;
    const { relation, pct } = compare(history.current_eur, average);
    return fill(this.text.vs[relation], { pct: this.percent.format(pct / 100), ...this.names(key) });
  }

  // The figcaption and caption: what a reader sees, and what the SVG's label says in full.
  private describe(history: RouteHistory, { points }: RangeLine) {
    const t = this.text;
    const lead = headlineKey(history);
    const now = history.current_eur === null ? '' : fill(t.now, { price: this.money.format(history.current_eur) });
    const headline = lead && this.versus(history, lead);
    const line = part(this.root, '.now');
    line.replaceChildren();
    if (now) line.append(html('b', '', now));
    // A non-breaking hyphen keeps "3-month" whole when the headline wraps. No lookbehind: Safari before 16.4 can't parse
    // one, and a parse error would take the whole deals board down with it.
    if (now && headline) line.append(' · ', html('span', 'u', headline.replace(/(\S)-(?=\S)/g, '$1\u2011')));

    const others = HISTORY.headline
      .filter((key) => key !== lead)
      .map((key) => ({ na: averageOf(history, key) === null, text: this.upper(this.versus(history, key) ?? fill(t.na, this.names(key))) }));
    part(this.root, '.vs').replaceChildren(...others.map(({ na, text }) => html('li', na ? 'na' : '', text)));

    const average = rangeAverage(history, this.range);
    const rangeNames = this.names(HISTORY.average[this.range]);
    part(this.root, '.cap').textContent = [
      everyCheck(this.range) ? t.caption.every : t.caption.daily,
      usualRuns(points).length ? t.caption.usualLine : '',
      fill(average === null ? t.caption.noAvg : t.caption.avg, rangeNames),
      t.caption.usual,
      this.open ? t.caption.open : '',
    ]
      .filter(Boolean)
      .join(' ');

    const values = HISTORY.headline
      .map((key) => ({ key, value: averageOf(history, key) }))
      .filter(({ value }) => value !== null)
      .map(({ key, value }) => fill(t.avgIs, { ...this.names(key), price: this.money.format(value!) }));
    const usual = latestUsual(points);
    if (usual !== null) values.push(fill(t.avgIs, { avg: t.usual, price: this.money.format(usual) }));
    const sentences = [[now, headline].filter(Boolean).join(', '), ...others.map(({ text }) => text), ...values].filter(Boolean);
    this.summary = `${fill(t.summary, { route: this.title, span: t.ranges[this.range].span })} ${sentences.map((s) => this.upper(s)).join('. ')}.`;
  }

  private draw(history: RouteHistory, { points, start, end }: RangeLine) {
    const box = this.chart;
    const W = box.clientWidth;
    this.width = W;
    box.replaceChildren();
    if (!W) return;
    const range = this.range;
    const H = W < HISTORY.compactBelow ? HISTORY.height.compact : HISTORY.height.wide;
    if (!points.length) return;
    const average = rangeAverage(history, range);
    const { lo, hi, step } = chartScale(points, average);
    const plot = W - PAD.right - PAD.plot;
    const X = (t: number) => ((t - start) / (end - start)) * plot;
    const Y = (v: number) => PAD.top + ((hi - v) / (hi - lo)) * (H - PAD.top - PAD.bottom);
    const f = (n: number) => n.toFixed(1);

    const chart = svg('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': this.summary });
    for (let v = lo; v <= hi; v += step) {
      chart.append(svg('line', { class: 'grid', x1: 0, x2: W, y1: f(Y(v)), y2: f(Y(v)) }));
      if (v > lo) chart.append(svg('text', { class: 'axis', x: 0, y: f(Y(v) - 4) }, this.money.format(v)));
    }
    const ticks = range === '1m' ? this.day : this.month;
    for (const t of timeTicks(range, start, end)) {
      const x = X(t);
      if (x >= PAD.tick && x <= W - PAD.tick) chart.append(svg('text', { class: 'axis', x: f(x), y: H - 6, 'text-anchor': 'middle' }, ticks.format(t)));
    }
    const pathOf = (line: readonly ChartPoint[]) => line.map(({ t, v }, i) => `${i ? 'L' : 'M'}${f(X(t))} ${f(Y(v))}`).join('');
    const d = pathOf(points);
    const usual = usualRuns(points);
    const usualMark = (run: readonly ChartPoint[]) =>
      run.length > 1 ? svg('path', { class: 'usual', d: pathOf(run) }) : svg('circle', { class: 'usual-dot', cx: f(X(run[0].t)), cy: f(Y(run[0].v)), r: 2 });
    const firstX = X(points[0].t);
    const last = points.at(-1)!;
    const today = { cx: f(X(last.t)), cy: f(Y(last.v)) };
    chart.append(
      svg('path', { class: 'area', d: `${d}L${today.cx} ${f(Y(lo))}L${f(firstX)} ${f(Y(lo))}Z` }),
      ...usual.map(usualMark),
      svg('path', { class: 'line', d }),
    );
    if (average !== null) {
      chart.append(svg('line', { class: 'avg', x1: 0, x2: W - PAD.right, y1: f(Y(average)), y2: f(Y(average)) }));
    } else if (firstX > W / 4) {
      const note = fill(this.text.since, { date: this.first.format(points[0].t) });
      chart.append(svg('text', { class: 'empty-note', x: f(firstX / 2), y: f((H - PAD.bottom + PAD.top) / 2), 'text-anchor': 'middle' }, note));
    }
    chart.append(svg('circle', { class: 'ring', ...today, r: 7 }), svg('circle', { class: 'today', ...today, r: 5 }));

    const cross = svg('line', { class: 'cross', y1: PAD.top, y2: H - PAD.bottom, visibility: 'hidden' });
    const dot = svg('circle', { class: 'hover-dot', r: 4, visibility: 'hidden' });
    chart.append(cross, dot);
    const tip = html('div', 'tip');
    tip.hidden = true;

    const legend = html('p', 'legend');
    legend.setAttribute('aria-hidden', 'true');
    const item = (mark: '' | 'usual' | 'avg', label: string, value?: number) => {
      const span = html('span');
      span.append(html('i', mark), label);
      if (value !== undefined) span.append(' ', html('b', '', this.money.format(value)));
      return span;
    };
    legend.append(item('', this.text.lowest));
    if (usual.length) legend.append(item('usual', this.text.usual));
    if (average !== null) legend.append(item('avg', this.text.ranges[range].avg, average));
    box.append(legend, chart, tip);

    const label = everyCheck(range) ? this.time : this.day;
    const hover = (visible: boolean) => {
      for (const node of [cross, dot]) node.setAttribute('visibility', visible ? 'visible' : 'hidden');
      tip.hidden = !visible;
    };
    // clientX against the SVG's own box: offsetX is relative to whichever child is under the pointer in some browsers.
    chart.addEventListener('pointermove', (event) => {
      const frame = chart.getBoundingClientRect();
      const top = frame.top - box.getBoundingClientRect().top;
      const point = nearest(points, start + ((event.clientX - frame.left) / plot) * (end - start));
      const x = X(point.t);
      const y = Y(point.v);
      for (const name of ['x1', 'x2']) cross.setAttribute(name, f(x));
      dot.setAttribute('cx', f(x));
      dot.setAttribute('cy', f(y));
      hover(true);
      tip.textContent = `${label.format(point.t)} · ${this.money.format(point.v)}`;
      tip.style.left = `${Math.min(Math.max(x, PAD.tip), W - PAD.tip)}px`;
      tip.style.top = `${y + top}px`;
    });
    chart.addEventListener('pointerleave', () => hover(false));
  }
}
