import { CONTRACT_1_12, DEALS, EVENTS, HISTORY, SIGN_IN, SITE_HOST, WEB_SEARCH } from '../app';
import type { Dict } from '../i18n';
import { fill, plural, type Plural } from '../i18n/text';
import { storedHint } from './auth';
import { AuthState } from './auth-state';
import { Combobox, matchPlaces } from './combobox';
import {
  addressOf,
  apiTrip,
  barWidth,
  boardOf,
  bookmarkHint,
  dealCount,
  dealKey,
  flightLength,
  foundAgo,
  hintSettled,
  movesOnOpening,
  nightsOf,
  parseState,
  pathOf,
  planLink,
  readOrigins,
  safeBookUrl,
  serialise,
  settleHint,
  showAllOffered,
  writeOrigins,
  type DealsState,
  type DestinationPage,
  type Trip,
} from './deals-state';
import { byId, clone, part } from './dom';
import { DEAL_TIERS, getDeals, getMeta, proCaller, setCaller, type Deal, type DealTier, type Place } from './ffly-api';
import { drawSpark, forgetHistory, historyOf, sampleOf, type ChartRoute } from './history-chart';
import { historyCell, isOpen, monthOf, type HistoryRoute } from './history-state';
import { LegHistory } from './leg-history';
import { renderNav } from './nav-account';
import { placeNotice, placeOption } from './place-option';
import { addPlace, cityOf, countryNamer, placeName, removePlace } from './places';
import { PlacesStore } from './places-store';
import { focusBox } from './sheet';
import { track } from './track';

type Text = Dict['deals']['script'] & {
  nights: Plural;
  remove: string;
  trip: Record<Trip, string>;
  tier: Record<DealTier, string>;
  tripLabel: string;
  tierLabel: string;
  pick: string;
  copied: string;
  allAirports: string;
};

const board = byId('deals-board');
const { prefix, city, dest: destPage, text } = JSON.parse(board.dataset.deals!) as { prefix: string; city?: string; dest?: DestinationPage; text: Text };
const pathCity = city?.toUpperCase();
// The build already named the cities the page opens on: each keeps that name until the place list is here.
const builtNames = new Map(
  [...document.querySelectorAll<HTMLElement>('#deal-origins .origin')].map((chip) => [chip.dataset.code, chip.querySelector('.origin-name')?.textContent]),
);
const LOCALE = document.documentElement.lang;
const el = {
  origins: byId('deal-origins'),
  add: byId<HTMLButtonElement>('deal-add'),
  combo: byId('deal-combo'),
  input: byId<HTMLInputElement>('deal-city'),
  list: byId('deal-city-list'),
  trip: byId<HTMLButtonElement>('deal-trip'),
  tier: byId<HTMLButtonElement>('deal-tier'),
  link: byId('deal-link'),
  copy: byId<HTMLButtonElement>('deal-copy'),
  copied: byId('deal-copied'),
  where: byId('board-where'),
  count: byId('board-count'),
  rows: byId('deal-rows'),
  state: byId('deal-state'),
  message: byId('deal-message'),
  retry: byId<HTMLButtonElement>('deal-retry'),
  more: byId('deal-more'),
  all: byId<HTMLButtonElement>('deal-all'),
  proRow: byId('deal-pro'),
};

const storage = (): Storage | undefined => {
  try {
    return localStorage;
  } catch {
    return undefined;
  }
};

// Read before this visit's first load stores its own cities.
const savedOrigins = readOrigins(storage());
const returning = !document.referrer && savedOrigins.length > 0;
let state: DealsState = parseState(new URLSearchParams(location.search), pathCity, savedOrigins, destPage);
let places: Place[] = [];
let request = 0;
const placeholders = [...el.rows.children];
const countryName = countryNamer(LOCALE);
const money = (amount: number, currency: string) => {
  try {
    return new Intl.NumberFormat(LOCALE, { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${Math.round(amount)} ${currency}`;
  }
};
const percent = new Intl.NumberFormat(LOCALE, { style: 'percent' });
const integer = new Intl.NumberFormat(LOCALE);
const counted = (forms: Plural, n: number) => plural(LOCALE, forms, n, { n: integer.format(n) });
const dates = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', timeZone: 'UTC' });

const placeOf = (code: string) => cityOf(places, code);
const nameOf = (code: string) => {
  const place = placeOf(code);
  if (place) return placeName(place, LOCALE);
  return builtNames.get(code) || code;
};

function dateText(deal: Deal) {
  const depart = new Date(`${deal.depart}T00:00:00Z`);
  if (!deal.return) return dates.format(depart);
  const back = new Date(`${deal.return}T00:00:00Z`);
  return dates.formatRange?.(depart, back) ?? `${dates.format(depart)} – ${dates.format(back)}`;
}

function dealRow(deal: Deal, now: number): HTMLElement {
  const row = clone('deal-row-template');
  row.dataset.origin = deal.origin;
  row.dataset.dest = deal.dest;
  row.dataset.depart = deal.depart;
  row.dataset.back = deal.return ?? '';
  const place = placeOf(deal.dest);
  part(row, '.dest').textContent = nameOf(deal.dest);
  const country = place ? countryName(place.country) : '';
  const when = dateText(deal);
  part(row, '.dates').textContent = when;
  const nights = nightsOf(deal);
  const stay = nights === undefined ? text.oneWay : plural(LOCALE, text.nights, nights);
  const from = state.origins.length > 1 ? fill(text.fromCity, { city: nameOf(deal.origin) }) : '';
  const time = flightLength(deal.duration_min, LOCALE);
  const length = time && deal.return ? fill(text.upTo, { time }) : time;
  part(row, '.nights').textContent = [stay, length].filter(Boolean).join(' · ');
  part(row, '.country').textContent = [country, from].filter(Boolean).join(' · ');
  part(row, '.price').textContent = money(deal.price, deal.currency);
  part(row, '.usual').textContent = fill(text.usually, { price: money(deal.usual_price, deal.currency) });
  part(row, '.pct-n').textContent = percent.format(deal.discount_pct / 100);
  const top = deal.tier === 'incredible';
  const tier = part(row, '.tier');
  tier.textContent = text.tiers[deal.tier] ?? '';
  tier.classList.toggle('top', top);
  const bar = part(row, '.bar i');
  bar.style.width = `${barWidth(deal.discount_pct)}%`;
  bar.classList.toggle('top', top);
  const found = foundAgo(deal.found_at, now, LOCALE);
  part(row, '.found').textContent = found;
  // A phone's two short lines of small print: when, then where and how fresh. The filter already says "one way", so the
  // start city takes its place.
  const oneWay = state.trip === 'oneway';
  part(row, '.meta-when').textContent = [when, oneWay ? from : stay].filter(Boolean).join(' · ');
  part(row, '.meta-where').textContent = [country, oneWay ? '' : from, found].filter(Boolean).join(' · ');
  part(row, '.length').textContent = length;
  const book = part<HTMLAnchorElement>(row, '.book');
  const url = safeBookUrl(deal.book_url);
  if (url) {
    book.href = url;
    book.textContent = text.book;
    book.addEventListener('click', () => track(EVENTS.book, { placement: 'deals', kind: deal.tier }));
  } else {
    book.remove();
  }
  const plan = part<HTMLAnchorElement>(row, '.plan');
  plan.href = planLink(deal, prefix);
  plan.textContent = text.plan;
  // On a phone the city name is the Plan a trip link (the row has no room for both).
  const dest = part<HTMLAnchorElement>(row, '.dest');
  dest.href = plan.href;
  dest.setAttribute('aria-label', `${text.plan}: ${dest.textContent}`);
  return row;
}

const bookmark = (of: DealsState = state) => serialise(of, prefix, destPage);
const bookmarkUrl = () => `${location.origin}${bookmark()}`;
const pagePath = location.pathname;
const navigation = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;

// A city with a page is shown on it (bug 008): /deals?from=WAR, or /deals opening on stored cities, replaces itself
// with /deals/war; a city picked here is a new entry. An emptied list stays on the page.
function moveTo(next: DealsState, mode: 'replace' | 'assign'): boolean {
  const target = bookmark(next);
  if (!next.origins.length || pathOf(target) === pagePath) return false;
  location[mode](`${addressOf(target, location.search)}${location.hash}`);
  return true;
}

function showMessage(message: string | undefined, retry = false) {
  el.state.hidden = message === undefined;
  el.message.textContent = message ?? '';
  el.retry.hidden = !retry;
}

// Busy is aria-disabled, never `disabled`: disabling the focused button drops the focus to the page, so a failed Show all
// would leave a keyboard user nowhere.
const showingAll = () => el.all.getAttribute('aria-disabled') === 'true';
const busyAll = (busy: boolean) => (busy ? el.all.setAttribute('aria-disabled', 'true') : el.all.removeAttribute('aria-disabled'));

function showMore(total?: number) {
  el.more.hidden = total === undefined;
  busyAll(false);
  el.all.textContent = total === undefined ? '' : counted(text.showAll, total);
}

function loading() {
  el.rows.replaceChildren(...placeholders);
  el.rows.setAttribute('aria-busy', 'true');
  showPro(false);
  showMore(undefined);
  el.count.textContent = '';
  showMessage(undefined);
}

const dealRows = () => el.rows.querySelectorAll<HTMLElement>('tr.row[data-dest]');

// Show all keeps the drawn rows until the whole list is here; the focus then goes on to the first row it added.
function focusRow(index: number) {
  const link = dealRows()[index]?.querySelector<HTMLElement>('a[href]');
  if (link) link.focus();
  else focusBox(board);
}

// A load asks for the best DEALS.pageSize (bug 482); Show all asks the same query again with no limit.
async function load(all = false) {
  const asked = ++request;
  const origins = [...state.origins];
  el.where.textContent = origins.join(', ');
  if (!origins.length) {
    el.rows.replaceChildren();
    el.rows.setAttribute('aria-busy', 'false');
    showPro(false);
    showMore(undefined);
    el.count.textContent = '';
    return showMessage(text.pick);
  }
  const drawn = dealRows().length;
  if (all) busyAll(true);
  else loading();
  const destinations = destPage ? [destPage.code] : undefined;
  const limit = all ? undefined : DEALS.pageSize;
  const [outcome] = await Promise.all([getDeals({ origins, destinations, trip: apiTrip(state.trip), tierMin: state.min, limit }), placesReady]);
  if (outcome.kind === 'ok' && outcome.view.deals.some((deal) => deal && !(placeOf(deal.origin) && placeOf(deal.dest)))) await newerPlaces();
  if (asked !== request) return;
  if (all && outcome.kind !== 'ok') {
    busyAll(false);
    return showMessage(outcome.kind === 'unknown' ? text.unknown : text.down);
  }
  el.rows.setAttribute('aria-busy', 'false');
  el.rows.replaceChildren();
  if (outcome.kind === 'unknown') return showMessage(text.unknown);
  if (outcome.kind === 'error') return showMessage(text.down, true);
  // A destination page's cities are the page's, not the visitor's: /deals keeps opening on the visitor's own.
  if (!destPage) writeOrigins(storage(), origins);
  const view = boardOf(outcome.view);
  const now = Date.now();
  el.rows.replaceChildren(...view.deals.map((deal) => dealRow(deal, now)));
  showPro(true);
  decorateRows();
  // The count is every deal the query matched, though only the best DEALS.pageSize are drawn until Show all.
  const total = dealCount({ total: outcome.view.total, deals: view.deals });
  const newest = view.newest === undefined ? '' : ` · ${fill(text.newest, { time: foundAgo(view.newest, now, LOCALE) })}`;
  el.count.textContent = total ? `${counted(text.count, total)}${newest}` : '';
  showMore(showAllOffered(outcome.view) ? total : undefined);
  showMessage(view.empty ? fill(text.empty, { cities: origins.map(nameOf).join(', ') }) : undefined);
  if (all) focusRow(drawn);
}

function renderOrigins() {
  const focused = [...el.origins.children].findIndex((chip) => chip.contains(document.activeElement));
  el.origins.replaceChildren(
    ...state.origins.map((code) => {
      const chip = clone('origin-template');
      part(chip, '.origin-name').textContent = nameOf(code);
      part(chip, '.code').textContent = code;
      const remove = part<HTMLButtonElement>(chip, '.origin-x');
      remove.setAttribute('aria-label', fill(text.remove, { city: nameOf(code) }));
      remove.addEventListener('click', () => change({ origins: removePlace(state.origins, code) }));
      return chip;
    }),
  );
  renderAdd();
  if (focused >= 0) focusChip(focused);
}

// A redraw or a removal replaces the chip that had the focus: it goes to the one now in its place.
function focusChip(index: number) {
  const buttons = [...el.origins.querySelectorAll<HTMLButtonElement>('.origin-x')];
  (buttons[index] ?? buttons.at(-1) ?? el.add).focus();
}

function renderAdd() {
  el.add.hidden = !el.combo.hidden || state.origins.length >= DEALS.maxOrigins;
}

function renderPick(button: HTMLButtonElement, value: string, label: string, name: string) {
  button.dataset.value = value;
  button.textContent = name;
  button.setAttribute('aria-label', `${label}: ${name}`);
}

function renderControls() {
  renderPick(el.trip, state.trip, text.tripLabel, text.trip[state.trip]);
  renderPick(el.tier, state.min, text.tierLabel, text.tier[state.min]);
  el.copied.textContent = '';
  el.link.textContent = `${SITE_HOST}${bookmark()}`;
  // A page that did not move on opening (movesOnOpening) keeps its own path rather than name another page's.
  if (state.origins.length && pathOf(bookmark()) !== pagePath) return;
  const address = addressOf(bookmark(), location.search);
  if (`${location.pathname}${location.search}` !== address) history.replaceState(history.state, '', `${address}${location.hash}`);
}

function change(next: Partial<DealsState>) {
  const tripChanged = next.trip !== undefined && next.trip !== state.trip;
  // The page left behind keeps its own state: Back restores it from the cache as it was drawn.
  const updated = { ...state, ...next };
  if (moveTo(updated, 'assign')) return;
  state = updated;
  renderOrigins();
  renderControls();
  if (tripChanged || next.origins) legHistory?.reset();
  void load();
  if (tripChanged) void showHistory();
}

const nextOf = <T>(list: readonly T[], value: T) => list[(list.indexOf(value) + 1) % list.length];
el.trip.addEventListener('click', () => change({ trip: state.trip === 'oneway' ? 'round' : 'oneway' }));
el.tier.addEventListener('click', () => change({ min: nextOf(DEAL_TIERS, state.min) }));
el.retry.addEventListener('click', () => {
  focusBox(board);
  void load();
});
el.all.addEventListener('click', () => {
  if (!showingAll()) void load(true);
});

el.copy.addEventListener('click', async () => {
  closeHint('copy');
  const url = bookmarkUrl();
  el.copied.textContent = '';
  try {
    await navigator.clipboard.writeText(url);
    el.copied.textContent = text.copied;
  } catch {
    el.link.textContent = url;
    getSelection()?.selectAllChildren(el.link);
  }
});

const cityOptions = (query: string) =>
  matchPlaces(places, query, { exclude: new Set(state.origins), limit: WEB_SEARCH.placeMatches, lang: LOCALE });

function pickerNotice() {
  if (!places.length) return text.loadingCities;
  return cityOptions(el.input.value).length ? undefined : text.noMatch;
}

function pickCity(place: Place) {
  change({ origins: addPlace(state.origins, place.code, DEALS.maxOrigins) });
  closeCombo();
}

const comboBox = new Combobox({
  input: el.input,
  list: el.list,
  options: cityOptions,
  renderOption: (place) => placeOption(place, { lang: LOCALE, allAirports: text.allAirports, country: countryName }),
  renderNotice: (notice) => placeNotice(notice, false),
  notice: pickerNotice,
  onPick: pickCity,
});

const placesStore = new PlacesStore(storage());
const loadPlaces = () =>
  placesStore
    .load()
    .then((set) => {
      places = set?.places ?? [];
      renderOrigins();
      comboBox.update();
    })
    .catch(() => undefined);
const placesReady = loadPlaces();

// A deal's place this list does not know means a newer list exists (bug 014): asked for once a page, before the rows are
// drawn, or a row would show a bare airport code. A slow answer never holds the deals past DEALS.placesWaitMs.
let newerAsked: Promise<void> | undefined;
const newerPlaces = () => {
  newerAsked ??= getMeta()
    .then((meta) => placesStore.refresh(meta))
    .then((set) => {
      places = set.places;
      renderOrigins();
      comboBox.update();
    })
    .catch(() => undefined);
  return Promise.race([newerAsked, new Promise<void>((resolve) => setTimeout(resolve, DEALS.placesWaitMs))]);
};

function hideCombo() {
  el.combo.hidden = true;
  renderAdd();
}

function closeCombo() {
  el.input.value = '';
  hideCombo();
  if (el.add.hidden) focusChip(state.origins.length - 1);
  else el.add.focus();
}

el.add.addEventListener('click', () => {
  if (!places.length) void loadPlaces();
  el.combo.hidden = false;
  renderAdd();
  el.input.focus();
});
// After Combobox's own handler: what it took (a picked row, an open list closed) is already prevented.
el.input.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && (!event.defaultPrevented || !el.input.value)) closeCombo();
  if (event.key !== 'Enter' || event.defaultPrevented || !el.input.value.trim()) return;
  // The pick moves the focus to a button, which this same key press would then click.
  event.preventDefault();
  const [first] = cityOptions(el.input.value);
  if (first) pickCity(first);
});
part(el.combo, '.combo-clear').addEventListener('click', () => {
  el.input.value = '';
  el.input.focus();
  comboBox.close();
});
// Back and Done keep the focus in the closing sheet, so focusout never hides an empty field. After Combobox's own
// handlers: "+" takes the focus from the sheet box they refocus.
for (const button of el.combo.querySelectorAll('.combo-back, .combo-done')) {
  button.addEventListener('click', () => {
    if (!el.input.value) closeCombo();
  });
}
el.combo.addEventListener('focusout', (event) => {
  const next = event.relatedTarget as Node | null;
  if (!el.input.value && !el.combo.contains(next) && !el.combo.querySelector('.sheet-open')) hideCombo();
});

const hint = {
  box: byId('deal-hint'),
  share: byId<HTMLButtonElement>('deal-hint-share'),
};
const phone = matchMedia('(pointer: coarse)').matches;
const canShare = phone && 'share' in navigator;

function closeHint(kind: string) {
  settleHint(storage());
  if (hint.box.hidden) return;
  hint.box.hidden = true;
  track(EVENTS.bookmark, { placement: 'deals', kind });
}

function showHint(pro: boolean) {
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  if (!bookmarkHint({ settled: hintSettled(storage()), standalone, returning, pro })) return;
  // A phone has no shortcut to teach: its share sheet holds Add Bookmark and Add to Home Screen.
  part(hint.box, '.hint-key').hidden = phone;
  part(hint.box, '.hint-phone').hidden = !phone;
  hint.share.hidden = !canShare;
  if (/Mac|iPhone|iPad/.test(navigator.platform)) byId('deal-hint-kbd').textContent = DEALS.bookmarkKeys.mac;
  hint.box.hidden = false;
  track(EVENTS.bookmark, { placement: 'deals', kind: 'shown' });
}

const shareBookmark = () =>
  navigator.share({ title: document.title, url: bookmarkUrl() }).then(
    () => closeHint('share'),
    () => undefined,
  );
hint.share.addEventListener('click', shareBookmark);
// On a phone the share button replaces the bookmark line (deals.css, by pointer, known at first paint); a phone browser
// without a share sheet copies the link instead.
byId('deal-share').addEventListener('click', () => {
  if (canShare) void shareBookmark();
  else el.copy.click();
});
byId('deal-hint-close').addEventListener('click', () => closeHint('closed'));
// The browser still makes the bookmark: the key press is only watched. Chrome's autofill sends keydowns with no key.
document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key?.toLowerCase() === 'd') closeHint('shortcut');
});

// A signed-in Pro account sees every route's price history; a signed-out visitor sends no header at all.
let resumed = false;
const auth =
  CONTRACT_1_12 && SIGN_IN
    ? new AuthState({
        fetch: (url, init) => fetch(url, init),
        hint: storedHint,
        onChange: () => {
          if (!resumed) return;
          forgetHistory();
          void load();
          void refreshAccount();
        },
      })
    : undefined;
setCaller(auth);

// The header shows the session the search page started, with its plan; Pro is never asked to bookmark.
async function showAccount(): Promise<boolean> {
  if (!auth) return false;
  document.querySelector<HTMLElement>('.pro-sign-in')?.toggleAttribute('hidden', auth.signedIn);
  if (!auth.signedIn) {
    renderNav(false);
    return false;
  }
  const isPro = proCaller(await getMeta().catch(() => undefined), CONTRACT_1_12);
  renderNav(auth.signedIn, isPro ? 'pro' : 'free');
  return isPro;
}

const refreshAccount = () =>
  showAccount().then((isPro) => {
    pro = isPro;
    void showHistory();
    return isPro;
  });

// Price history (spec 021), on a city page only. Free sees the city's open route of the day in its row, and a fixed
// locked shape in every other row that points at the Pro row; a Pro account sees each route's own line. A row's line
// opens that route's card under the deal (leg-history.ts), never above the board. Without an open route the board is
// as before.
const historyBox = document.querySelector<HTMLElement>('figure.history');
const legHistory = historyBox && pathCity ? new LegHistory(historyBox, LOCALE, () => pro) : undefined;
const sample = legHistory && pathCity ? sampleOf(pathCity) : Promise.resolve(undefined);
let pro = false;
let boardShown = false;
let openRoute: HistoryRoute | undefined;
let historyKnown = false;
let historyAsked = 0;

const chartRoute = (route: HistoryRoute, depart?: string): ChartRoute => ({
  origin: route.origin,
  dest: route.dest,
  trip: apiTrip(state.trip),
  month: monthOf(depart),
});
const routeNames = (route: HistoryRoute) => ({ from: nameOf(route.origin), to: nameOf(route.dest) });
const routeOf = (row: HTMLElement): HistoryRoute => ({ origin: row.dataset.origin!, dest: row.dataset.dest! });

// Every deal is free (ffly API 1.29.0): the Pro row is only for Free beside the chart, which ffly Pro opens for every route.
function showPro(board: boolean) {
  boardShown = board;
  el.proRow.hidden = !(board && openRoute !== undefined && !pro);
}

async function showHistory() {
  if (!legHistory) return;
  const asked = ++historyAsked;
  const [dest] = await Promise.all([sample, placesReady]);
  const route = dest && pathCity ? { origin: pathCity, dest } : undefined;
  const answer = route ? await historyOf(chartRoute(route), HISTORY.defaultRange) : undefined;
  if (asked !== historyAsked) return;
  historyKnown = true;
  openRoute = route && isOpen(answer) ? route : undefined;
  showPro(boardShown);
  decorateRows();
}

const sparks =
  'IntersectionObserver' in window
    ? new IntersectionObserver(
        (entries) => {
          for (const { isIntersecting, target } of entries) {
            if (!isIntersecting) continue;
            sparks?.unobserve(target);
            void ownSpark(target as HTMLElement);
          }
        },
        { rootMargin: HISTORY.sparkMargin },
      )
    : undefined;

async function ownSpark(row: HTMLElement) {
  const answer = await historyOf(chartRoute(routeOf(row), row.dataset.depart), HISTORY.spark.range);
  // The row may have been redecorated meanwhile (signed out): never draw into a locked shape.
  const spark = row.isConnected ? row.querySelector('td.c7 .spark:not(.locked)') : null;
  if (!spark) return;
  if (!isOpen(answer) || !drawSpark(spark, answer)) spark.closest('td')!.replaceChildren();
}

function decorateRows() {
  sparks?.disconnect();
  el.rows.querySelectorAll('tr.history-row').forEach((row) => row.remove());
  // The column is prerendered on a city page and kept until the first answer, so it never comes and goes.
  board.classList.toggle('with-history', openRoute !== undefined || (legHistory !== undefined && !historyKnown));
  if (!openRoute || !legHistory) {
    legHistory?.reset();
    return;
  }
  for (const [index, row] of [...el.rows.querySelectorAll<HTMLElement>('tr.row[data-dest]')].entries()) {
    const cell = part(row, 'td.c7');
    if (!cell) continue;
    const route = routeOf(row);
    const kind = historyCell(route, openRoute, pro);
    if (kind === 'locked') {
      cell.replaceChildren(clone('history-locked-template'));
      continue;
    }
    const toggle = clone('history-open-template') as HTMLButtonElement;
    cell.replaceChildren(toggle);
    const holder = clone('history-row-template');
    const box = part(holder, '.leg-history');
    box.id = `deal-history-${index}`;
    row.after(holder);
    const { depart, back } = row.dataset;
    const chart = chartRoute(route, depart);
    legHistory.attachSlot({ key: dealKey({ ...chart, depart, back }), route: chart, names: routeNames(route), row, toggle, box });
    if (sparks) sparks.observe(row);
    else void ownSpark(row);
  }
  // Only over drawn deals: while the board loads (a sign-in's redraw) the open card waits for its deal to come back.
  if (boardShown) legHistory.closeIfGone();
}

const moved = !destPage && movesOnOpening(navigation?.type, document.referrer, location.origin) && moveTo(state, 'replace');
if (!moved) {
  renderOrigins();
  renderControls();
  void (auth?.resume() ?? Promise.resolve())
    .catch(() => undefined)
    .then(() => {
      resumed = true;
      void refreshAccount().then(showHint);
      return load();
    });
}
