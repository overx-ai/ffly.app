import { WEB_SEARCH } from '../app';
import { addDays, daysBetween } from './calendar';
import {
  EMPTY_REASONS,
  KIT_KINDS,
  type EmptyReason,
  type KitKind,
  type Leg,
  type OfferKind,
  type Pin,
  type Route,
  type SearchRequest,
  type SearchView,
  type TripKitOffer,
} from './ffly-api';

export type Warn = 'stops' | 'early' | 'late';

export interface Format {
  name: (code: string) => string;
  money: (amount: number) => string;
  day: (iso: string) => string;
  stay: (from: string, to?: string | null) => string;
}

export interface LegRow {
  day: string;
  time: string;
  from: string;
  fromCode: string;
  to: string;
  toCode: string;
  carrier: string;
  stops: number;
  price: string;
  book: BookLink[];
  nights?: number;
}

export interface BookLink {
  kind: OfferKind | 'link';
  url: string;
}

export interface KitStop {
  text: string;
  url: string;
}

export interface KitPartner {
  name: string;
  stops: KitStop[];
}

export interface KitGroup {
  kind: KitKind;
  partners: KitPartner[];
}

export interface RouteRow {
  rank: number;
  kind: 'full' | 'partial' | 'locked';
  route: string;
  dates: string;
  nights: string;
  flights: number;
  warnings: Warn[];
  total: string;
  price: number;
  stops: number;
  nCities: number;
  legs: LegRow[];
  proSaving?: number;
  kit: KitGroup[];
  daytime?: boolean;
}

const WARNS: Warn[] = ['stops', 'early', 'late'];
const LATE_FLAGS = ['late', 'after_midnight'];

export function warningsOf(legs: Leg[]): Warn[] {
  const found = new Set<Warn>();
  for (const leg of legs) {
    if (leg.stops > 0) found.add('stops');
    if (leg.dep && leg.dep < WEB_SEARCH.earlyBefore) found.add('early');
    if ((leg.arr && leg.arr >= WEB_SEARCH.lateFrom) || leg.flags?.some((f) => LATE_FLAGS.includes(f))) found.add('late');
  }
  return WARNS.filter((w) => found.has(w));
}

// The API's partner link is used as-is; anything but https is refused so a bad value cannot run script.
export function safeLink(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url).protocol === 'https:' ? url : undefined;
  } catch {
    return undefined;
  }
}

// 1.12.0 offers in the API's order (direct, then partner); else the leg's one link, as on 1.11.
export function bookLinks(leg: Leg, v12: boolean): BookLink[] {
  const offers = v12 ? (leg.offers ?? []) : [];
  const fromOffers = offers.flatMap((offer): BookLink[] => {
    const url = safeLink(offer.url);
    return url && (offer.kind === 'direct' || offer.kind === 'partner') ? [{ kind: offer.kind, url }] : [];
  });
  // One Book per leg (founder, 2026-10-17): telling two apart would name where the fare comes from.
  if (fromOffers.length) return fromOffers.slice(0, 1);
  const link = safeLink(leg.link);
  return link ? [{ kind: 'link', url: link }] : [];
}

type KitFormat = Pick<Format, 'name' | 'stay'>;

const stopText = (offer: TripKitOffer, f: KitFormat) =>
  [offer.city && f.name(offer.city), offer.check_in && f.stay(offer.check_in, offer.check_out)].filter(Boolean).join(', ');

// One partner's offers of a kind by link: stops that share a page are one entry, which names none of them, because the
// page opens none of them.
function kitPartners(offers: TripKitOffer[], f: KitFormat): KitPartner[] {
  const partners = new Map<string, Map<string, string>>();
  for (const offer of offers) {
    const url = safeLink(offer.url);
    if (!url) continue;
    const name = offer.seller ?? '';
    const stops = partners.get(name) ?? new Map<string, string>();
    const text = stopText(offer, f);
    stops.set(url, (stops.get(url) ?? text) === text ? text : '');
    partners.set(name, stops);
  }
  return [...partners].map(([name, stops]) => ({ name, stops: [...stops].map(([url, text]) => ({ text, url })) }));
}

// The Trip kit in a fixed order of kinds; an unknown kind or a link that is not https is left out. A partner without a
// name, or a stop without a text, gets the caller's generic one.
export function kitGroups(offers: TripKitOffer[] | null | undefined, f: KitFormat): KitGroup[] {
  const all = offers ?? [];
  return KIT_KINDS.map((kind) => ({ kind, partners: kitPartners(all.filter((offer) => offer.kind === kind), f) }))
    .filter((group) => group.partners.length > 0);
}

// nights[i] is the stay at leg i's destination, so the flight back has none.
const legRow = (leg: Leg, f: Format, nights: number | undefined, v12: boolean): LegRow => ({
  day: leg.day ? f.day(leg.day) : '',
  time: [leg.dep, leg.arr].filter(Boolean).join('–'),
  from: f.name(leg.from_place),
  fromCode: leg.origin ?? leg.from_place,
  to: f.name(leg.to_place),
  toCode: leg.dest ?? leg.to_place,
  carrier: leg.carrier ?? '',
  stops: leg.stops,
  price: leg.price != null ? f.money(leg.price) : '',
  book: bookLinks(leg, v12),
  nights,
});

function kindOf(route: Route): RouteRow['kind'] {
  if (route.legs?.length) return 'full';
  if (route.places?.length) return 'partial';
  return 'locked';
}

function routeRow(route: Route, rank: number, f: Format, v12: boolean): RouteRow {
  const legs = route.legs ?? [];
  const days = legs.map((l) => l.day).filter((d): d is string => Boolean(d));
  const kind = kindOf(route);
  return {
    rank,
    kind,
    route: (route.places ?? []).map(f.name).join(' → '),
    dates: days.length ? `${f.day(days[0])} – ${f.day(days[days.length - 1])}` : '',
    nights: route.nights?.join(' · ') ?? '',
    flights: legs.length,
    warnings: warningsOf(legs),
    total: f.money(route.price),
    price: route.price,
    stops: legs.reduce((sum, leg) => sum + leg.stops, 0),
    nCities: route.n_cities,
    legs: legs.map((l, i) => legRow(l, f, route.nights?.[i], v12)),
    proSaving: v12 && route.pro_preview && route.pro_preview.saving > 0 ? route.pro_preview.saving : undefined,
    kit: v12 ? kitGroups(route.trip_kit, f) : [],
    daytime: kind === 'full' && typeof route.daytime === 'boolean' ? route.daytime : undefined,
  };
}

// The web gets routes 1-3 in full and a locked tail; `more` counts any routes beyond the locked rows shown. `v12` reads
// contract 1.12.0's offers, Pro preview and Trip kit (CONTRACT_1_12); without it a 1.12.0 answer renders as 1.11's.
export function routeRows(view: Pick<SearchView, 'routes' | 'more_routes'>, f: Format, v12 = false) {
  const rows = view.routes.map((route, i) => routeRow(route, i + 1, f, v12));
  const lockedShown = rows.filter((r) => r.kind === 'locked').length;
  return { rows, more: Math.max(0, (view.more_routes ?? 0) - lockedShown) };
}

export interface DateWindow {
  date_from: string;
  date_to: string;
}

export interface EmptyExplanation {
  reason: EmptyReason;
  leg?: { from: string; to: string };
  windows: DateWindow[];
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isReason = (value: unknown): value is EmptyReason => EMPTY_REASONS.includes(value as EmptyReason);
// A day that only looks like one (2027-13-45) would make addDays and the day format throw, and the page render nothing.
const isDay = (value: unknown): value is string =>
  typeof value === 'string' && DAY.test(value) && Number.isFinite(Date.parse(value)) && addDays(value, 0) === value;
const isCode = (value: unknown): value is string => typeof value === 'string' && value.length > 0;

// ffly API 1.27.0: why a finished search found nothing, and the same trip moved to each nearby date with fares, the
// window keeping its length. A reopened history entry may be days old, so a date already past is no longer offered.
export function emptyExplanation(
  view: Pick<SearchView, 'routes' | 'empty_reason' | 'empty_leg' | 'nearest_dates'>,
  request: Pick<SearchRequest, 'date_from' | 'date_to'>,
  today: string,
): EmptyExplanation | undefined {
  if (view.routes.length || !isReason(view.empty_reason)) return undefined;
  const length = daysBetween(request.date_from, request.date_to);
  const nearest: unknown[] = Array.isArray(view.nearest_dates) ? view.nearest_dates : [];
  const days = [...new Set(nearest)].filter(isDay).filter((day) => day >= today && day !== request.date_from);
  const windows = days.map((day) => ({ date_from: day, date_to: addDays(day, length) }));
  if (view.empty_reason !== 'no_fares_for_leg') return { reason: view.empty_reason, windows };
  const leg = view.empty_leg;
  if (!isCode(leg?.from) || !isCode(leg.to)) return { reason: 'no_fares', windows };
  return { reason: 'no_fares_for_leg', leg: { from: leg.from, to: leg.to }, windows };
}

function shiftedPin(pin: Pin, shift: number): Pin {
  const moved = { ...pin, date_from: addDays(pin.date_from, shift) };
  if (pin.date_to) moved.date_to = addDays(pin.date_to, shift);
  return moved;
}

// The trip moved to a new window, its date pins moved with it so each stays on the same day of the trip. Skipped
// flights belong to the result they were skipped on, so they stay behind, as on a search from the form.
export function shiftedRequest(request: SearchRequest, window: DateWindow): SearchRequest {
  const shift = daysBetween(request.date_from, window.date_from);
  const { excluded: _, ...kept } = request;
  const moved: SearchRequest = { ...kept, ...window };
  if (request.pinned) moved.pinned = request.pinned.map((pin) => shiftedPin(pin, shift));
  return moved;
}
