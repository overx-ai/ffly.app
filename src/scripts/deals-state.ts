import { DEALS, type DealDestinationCode } from '../app';
import { SEEDED_CITIES } from '../deal-cities';
import { DEAL_TIERS, commaQuery, type Deal, type DealTier, type DealsView, type TripKind } from './ffly-api';
import { QUERY } from './prefs';

// The deals page's state and decisions, DOM-free (src/scripts/deals.ts draws them). The URL is the bookmark: the
// city in the path (/deals/war), more cities in `from=` (comma city codes), `trip=round` and `min=super|incredible`
// only when not the default. A destination page (/deals/to/bali, spec 035) keeps its path whatever the cities, and
// names them in `from=` only when they are not its edition's own.

export type Trip = 'oneway' | 'round';

export interface DealsState {
  origins: string[];
  trip: Trip;
  min: DealTier;
}

export interface DestinationPage {
  code: DealDestinationCode;
  slug: string;
  origins: readonly string[];
}

const PARAM = { from: 'from', trip: 'trip', min: 'min' } as const;
const CODE = /^[A-Z]{3}$/;

export function codesOf(raw: string | null | undefined): string[] {
  const codes = (raw ?? '').split(',').map((code) => code.trim().toUpperCase()).filter((code) => CODE.test(code));
  return [...new Set(codes)].slice(0, DEALS.maxOrigins);
}

// The path's city first; with no `from=`, the fallback: the cities this browser looked at last, or a destination page's.
function originsOf(from: string[], pathCity: string | undefined, fallback: readonly string[]): string[] {
  if (pathCity) return codesOf([pathCity, ...from].join(','));
  return from.length ? from : codesOf(fallback.join(','));
}

export function parseState(search: URLSearchParams, pathCity: string | undefined, stored: readonly string[], dest?: DestinationPage): DealsState {
  const min = search.get(PARAM.min);
  return {
    origins: originsOf(codesOf(search.get(PARAM.from)), pathCity, dest?.origins ?? stored),
    trip: search.get(PARAM.trip) === 'round' ? 'round' : 'oneway',
    min: DEAL_TIERS.find((tier) => tier === min) ?? 'good',
  };
}

const localeBase = (prefix: string) => (prefix ? `/${prefix}` : '');

// The first picked city's page, when it has one (a seeded hub).
export const cityPage = (origins: readonly string[]): string | undefined =>
  (SEEDED_CITIES as readonly string[]).includes(origins[0]) ? origins[0] : undefined;

const sameList = (a: readonly string[], b: readonly string[]) => a.join() === b.join();

// One address per view: the first city's page with the other cities in `from=`, else /deals?from= (bug 008). A
// destination page is its own address.
function addressParts(state: DealsState, dest: DestinationPage | undefined): { page: string; from: readonly string[] } {
  if (dest) return { page: `/to/${dest.slug}`, from: sameList(state.origins, dest.origins) ? [] : state.origins };
  const city = cityPage(state.origins);
  return city ? { page: `/${city.toLowerCase()}`, from: state.origins.slice(1) } : { page: '', from: state.origins };
}

export function serialise(state: DealsState, prefix: string, dest?: DestinationPage): string {
  const { page, from } = addressParts(state, dest);
  const path = `${localeBase(prefix)}/deals${page}`;
  const pairs: [string, string][] = [];
  if (from.length) pairs.push([PARAM.from, from.join(',')]);
  if (state.trip === 'round') pairs.push([PARAM.trip, state.trip]);
  if (state.min !== 'good') pairs.push([PARAM.min, state.min]);
  const query = commaQuery(pairs);
  return query ? `${path}?${query}` : path;
}

export const pathOf = (bookmark: string) => bookmark.split('?')[0];

const DEALS_PATH = /^(?:\/[a-z]{2})?\/deals(?:\/|$)/;

// Opening on a bookmark whose path is another page's moves there (bug 008), except on Back or Forward, which would move
// again and trap the visitor, and when one of this site's deals pages linked here ("Deals from other cities", the
// header): the cities that page stored would send the visitor straight back to it.
export function movesOnOpening(navigationType: string | undefined, referrer: string, origin: string): boolean {
  if (navigationType === 'back_forward') return false;
  try {
    const from = new URL(referrer);
    return from.origin !== origin || !DEALS_PATH.test(from.pathname);
  } catch {
    return true;
  }
}

// The address bar keeps parameters that are not the page's (utm_*, gclid): analytics reads them only after Accept. The
// bookmark shown and copied never carries them.
export function addressOf(path: string, search: string): string {
  const others = new URLSearchParams(search);
  for (const name of Object.values(PARAM)) others.delete(name);
  const query = others.toString();
  if (!query) return path;
  return `${path}${path.includes('?') ? '&' : '?'}${query}`;
}

export const apiTrip = (trip: Trip): TripKind => (trip === 'round' ? 'round_trip' : 'one_way');

export const sortDeals = (deals: readonly Deal[]) =>
  [...deals].sort((a, b) => b.discount_pct - a.discount_pct || a.price - b.price);

// The API stores every deal link tagged for the iPhone app (1B-bots spec 703); a click here is the website's.
const APP_DEAL_TAG = /([?&]marker=[^&#]*\.)ios_deals(?=[&#]|$)/;

export function safeBookUrl(url: unknown): string | undefined {
  if (typeof url !== 'string') return undefined;
  try {
    return new URL(url).protocol === 'https:' ? url.replace(APP_DEAL_TAG, '$1web_deals') : undefined;
  } catch {
    return undefined;
  }
}

// The web search opened on the deal's two cities: a round trip by default, which the visitor grows into a longer one.
export const planLink = (deal: Pick<Deal, 'origin' | 'dest'>, prefix: string) =>
  `${localeBase(prefix)}/search?${commaQuery([
    [QUERY.from, deal.origin],
    [QUERY.cities, deal.dest],
  ])}`;

const DAY_MS = 86_400_000;

export function nightsOf(deal: Pick<Deal, 'depart' | 'return'>): number | undefined {
  if (!deal.return) return undefined;
  const nights = Math.round((Date.parse(deal.return) - Date.parse(deal.depart)) / DAY_MS);
  return Number.isFinite(nights) && nights >= 0 ? nights : undefined;
}

export function foundAgo(foundAtS: number, nowMs: number, tag: string): string {
  const minutes = Math.max(1, Math.round((nowMs - foundAtS * 1000) / 60_000));
  const rtf = new Intl.RelativeTimeFormat(tag, { numeric: 'auto', style: 'short' });
  if (minutes < 60) return rtf.format(-minutes, 'minute');
  const hours = Math.round(minutes / 60);
  return hours < 48 ? rtf.format(-hours, 'hour') : rtf.format(-Math.round(hours / 24), 'day');
}

export function flightLength(minutes: number | null | undefined, tag: string): string {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) return '';
  const total = Math.round(minutes);
  const say = (n: number, unit: 'hour' | 'minute') => (n ? new Intl.NumberFormat(tag, { style: 'unit', unit, unitDisplay: 'short' }).format(n) : '');
  // No-break spaces, so a line that wraps never splits the length.
  return [say(Math.floor(total / 60), 'hour'), say(total % 60, 'minute')].filter(Boolean).join(' ').replace(/\s/g, '\u00a0');
}

export const barWidth = (pct: number) => Math.max(0, Math.min(100, Math.round((pct / DEALS.barFullPct) * 100)));

const isDay = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value));

// One malformed deal must not take the board down: Intl throws on an invalid date and, in older browsers, on a range
// that ends before it starts.
function isShowable(deal: Deal | null): deal is Deal {
  if (!deal) return false;
  const texts = [deal.origin, deal.dest, deal.currency];
  const numbers = [deal.price, deal.usual_price, deal.discount_pct, deal.found_at];
  if (!texts.every((value) => typeof value === 'string') || !numbers.every(Number.isFinite) || !isDay(deal.depart)) return false;
  return !deal.return || (isDay(deal.return) && deal.return >= deal.depart);
}

export interface Board {
  deals: Deal[];
  empty: boolean;
  newest?: number;
}

// Every caller gets every deal (ffly API 1.29.0), so `locked_count` is always 0 and the board never reads it.
export function boardOf(view: Pick<DealsView, 'deals'>): Board {
  const deals = sortDeals(view.deals.filter(isShowable));
  const newest = deals.length ? Math.max(...deals.map((deal) => deal.found_at)) : undefined;
  return { deals, empty: deals.length === 0, newest };
}

// ffly API 1.35.0 lists the `limit` best and counts the rest in `total`; an older API sends every deal and no total.
type Counted = Pick<DealsView, 'deals' | 'total'>;
const totalOf = ({ total }: Counted) => (typeof total === 'number' && Number.isFinite(total) ? total : undefined);
export const dealCount = (view: Counted) => totalOf(view) ?? view.deals.length;
export const showAllOffered = (view: Counted) => (totalOf(view) ?? 0) > view.deals.length;

type Box = Pick<Storage, 'getItem' | 'setItem'>;

export function readOrigins(box: Box | undefined): string[] {
  try {
    return codesOf(box?.getItem(DEALS.originsKey));
  } catch {
    return [];
  }
}

// A page can't see the visitor's bookmarks: back with no referrer and saved cities most likely means one of them.
export interface HintSignals {
  settled: boolean;
  standalone: boolean;
  returning: boolean;
  pro: boolean;
}
export const bookmarkHint = ({ settled, standalone, returning, pro }: HintSignals) => !(settled || standalone || returning || pro);

export function hintSettled(box: Box | undefined): boolean {
  try {
    return box?.getItem(DEALS.hintKey) != null;
  } catch {
    return false;
  }
}

export function settleHint(box: Box | undefined) {
  try {
    box?.setItem(DEALS.hintKey, '1');
  } catch {
    // Without storage the tip comes back on the next visit.
  }
}

export function writeOrigins(box: Box | undefined, origins: readonly string[]) {
  try {
    if (origins.length) box?.setItem(DEALS.originsKey, origins.join(','));
  } catch {
    // Storage blocked or full: the link is still the bookmark.
  }
}

// A deal's price history card stays open across a redraw of the same deal (sign-in, a tier change): its route, trip and
// dates. The month alone would let two deals in one month claim one card (bug 013).
export const dealKey = (deal: { origin: string; dest: string; trip: string; depart?: string; back?: string }) =>
  [deal.origin, deal.dest, deal.trip, deal.depart ?? '', deal.back ?? ''].join(' ');
