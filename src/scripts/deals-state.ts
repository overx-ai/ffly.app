import { DEALS } from '../app';
import { DEAL_TIERS, commaQuery, type Deal, type DealTier, type DealsView, type TripKind } from './ffly-api';

// The deals page's state and decisions, DOM-free (src/scripts/deals.ts draws them). The URL is the bookmark: the
// city in the path (/deals/war), more cities in `from=` (comma city codes), `trip=round` and `min=super|incredible`
// only when not the default.

export type Trip = 'oneway' | 'round';

export interface DealsState {
  origins: string[];
  trip: Trip;
  min: DealTier;
}

const CODE = /^[A-Z]{3}$/;

export function codesOf(raw: string | null | undefined): string[] {
  const codes = (raw ?? '').split(',').map((code) => code.trim().toUpperCase()).filter((code) => CODE.test(code));
  return [...new Set(codes)].slice(0, DEALS.maxOrigins);
}

// The path's city first; /deals without `from=` opens on the cities this browser looked at last.
export function parseState(search: URLSearchParams, pathCity: string | undefined, stored: readonly string[]): DealsState {
  const from = codesOf(search.get('from'));
  const origins = pathCity ? codesOf([pathCity, ...from].join(',')) : from.length ? from : codesOf(stored.join(','));
  const min = search.get('min');
  return {
    origins,
    trip: search.get('trip') === 'round' ? 'round' : 'oneway',
    min: (DEAL_TIERS as readonly string[]).includes(min ?? '') ? (min as DealTier) : 'good',
  };
}

const localeBase = (prefix: string) => (prefix ? `/${prefix}` : '');

// A city page stays itself while its city is still picked; without it the bookmark is /deals?from=.
export function serialise(state: DealsState, prefix: string, pathCity?: string): string {
  const onCity = pathCity !== undefined && state.origins.includes(pathCity);
  const path = `${localeBase(prefix)}/deals${onCity ? `/${pathCity.toLowerCase()}` : ''}`;
  const from = onCity ? state.origins.filter((code) => code !== pathCity) : state.origins;
  const query = commaQuery([
    ...(from.length ? [['from', from.join(',')] as [string, string]] : []),
    ...(state.trip === 'round' ? [['trip', 'round'] as [string, string]] : []),
    ...(state.min === 'good' ? [] : [['min', state.min] as [string, string]]),
  ]);
  return query ? `${path}?${query}` : path;
}

export const apiTrip = (trip: Trip): TripKind => (trip === 'round' ? 'round_trip' : 'one_way');

export const sortDeals = (deals: readonly Deal[]) =>
  [...deals].sort((a, b) => b.discount_pct - a.discount_pct || a.price - b.price);

export function safeBookUrl(url: unknown): string | undefined {
  if (typeof url !== 'string') return undefined;
  try {
    return new URL(url).protocol === 'https:' ? url : undefined;
  } catch {
    return undefined;
  }
}

// The web search opened on the deal's two cities: a round trip by default, which the visitor grows into a longer one.
export const planLink = (deal: Pick<Deal, 'origin' | 'dest'>, prefix: string) =>
  `${localeBase(prefix)}/search?${commaQuery([
    ['from', deal.origin],
    ['cities', deal.dest],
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

export const barWidth = (pct: number) => Math.max(0, Math.min(100, Math.round((pct / DEALS.barFullPct) * 100)));

export interface Board {
  deals: Deal[];
  locked: number;
  empty: boolean;
  newest?: number;
}

// The locked row shows while the API holds deals back (a Free caller); empty only when there is nothing either way.
export function boardOf(view: DealsView): Board {
  const deals = sortDeals(view.deals);
  const locked = Math.max(0, Math.floor(view.locked_count) || 0);
  const newest = deals.length ? Math.max(...deals.map((deal) => deal.found_at)) : undefined;
  return { deals, locked, empty: deals.length === 0 && locked === 0, newest };
}

type Box = Pick<Storage, 'getItem' | 'setItem'>;

export function readOrigins(box: Box | undefined): string[] {
  try {
    return codesOf(box?.getItem(DEALS.originsKey));
  } catch {
    return [];
  }
}

export function writeOrigins(box: Box | undefined, origins: readonly string[]) {
  try {
    if (origins.length) box?.setItem(DEALS.originsKey, origins.join(','));
  } catch {
    // Storage blocked or full: the link is still the bookmark.
  }
}
