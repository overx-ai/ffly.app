import { HISTORY } from '../app';
import type { Dict } from '../i18n';
import { fill } from '../i18n/text';
import { clone, part } from './dom';
import type { Leg } from './ffly-api';
import { HistoryCard, historyOf, sampleOf, type ChartRoute } from './history-chart';
import { historyCell, isOpen, legRoute, monthOf, sampleRoute, type HistoryRoute } from './history-state';

// Spec 024: a flight in the search results, or a deal on a city's deals board, opens its route's price history under it,
// and a second click closes it. One card at a time, moved between them. Pro sees each route's chart; anyone else the
// origin's open route of the day and a fixed locked shape elsewhere, without asking for that route's history. Nothing
// here re-runs the search or touches the browser history, and every answer comes from history-chart's per-page cache
// once asked.

type Names = { from: string; to: string };

export interface Slot {
  key: string;
  route: ChartRoute;
  names: Names;
  row: HTMLElement;
  toggle: HTMLButtonElement;
  box: HTMLElement;
}

// The same flight of the same result: a redraw (sort, sign-in) keeps its card open, another result's flight never does.
export const legKey = (rowId: string, route: HistoryRoute, day: string | null | undefined) => [rowId, route.origin, route.dest, day ?? ''].join(' ');

export class LegHistory {
  private readonly card: HistoryCard;
  private readonly text: Dict['history'];
  private open?: Slot;
  private asked = 0;

  constructor(
    figure: HTMLElement,
    locale: string,
    private readonly isPro: () => boolean,
  ) {
    this.card = new HistoryCard(figure, locale);
    this.text = JSON.parse(figure.dataset.history!) as Dict['history'];
  }

  attach(row: HTMLElement, leg: Leg, names: Names) {
    const route = legRoute(leg);
    const box = document.createElement('div');
    box.className = 'leg-history';
    box.id = `${row.id}-history`;
    box.hidden = true;
    part(row, 'td').append(box);
    const slot = this.attachSlot({
      key: legKey(row.id, route, leg.day),
      route: { ...route, trip: 'one_way', ...(leg.day ? { month: monthOf(leg.day) } : {}) },
      names,
      row,
      toggle: part<HTMLButtonElement>(row, '.leg-path'),
      box,
    });
    // The rest of the flight opens it too, but never Book, the ··· menu or the card itself.
    row.addEventListener('click', (event) => {
      if (!(event.target as Element).closest('a, button, .leg-history')) this.flip(slot);
    });
  }

  // A row whose toggle opens the card in `box`, its id already set; the same key reopens across a redraw.
  attachSlot(slot: Slot): Slot {
    slot.toggle.setAttribute('aria-controls', slot.box.id);
    slot.toggle.setAttribute('aria-expanded', 'false');
    slot.row.classList.add('has-history');
    slot.toggle.addEventListener('click', () => this.flip(slot));
    if (this.open?.key === slot.key) this.show(slot);
    return slot;
  }

  // The plan changed (signed in or out): the open card draws again for it.
  refresh() {
    if (this.open) void this.fill(this.open);
  }

  // A new result: nothing stays open.
  reset() {
    this.close();
  }

  // A redraw that left the open slot out: its card closes rather than reopen when that key comes back later.
  closeIfGone() {
    if (this.open && !this.open.box.isConnected) this.close();
  }

  private flip(slot: Slot) {
    if (this.open?.key === slot.key) return this.close();
    this.close();
    this.show(slot);
  }

  private show(slot: Slot) {
    this.open = slot;
    slot.box.hidden = false;
    slot.toggle.setAttribute('aria-expanded', 'true');
    slot.row.classList.add('history-open');
    void this.fill(slot);
  }

  private close() {
    const slot = this.open;
    this.open = undefined;
    this.asked++;
    this.card.hide();
    if (!slot) return;
    slot.box.hidden = true;
    slot.box.replaceChildren();
    slot.toggle.setAttribute('aria-expanded', 'false');
    slot.row.classList.remove('history-open');
  }

  private async fill(slot: Slot) {
    const asked = ++this.asked;
    const pro = this.isPro();
    const sample = pro ? undefined : await sampleOf(slot.route.origin);
    if (asked !== this.asked) return;
    const kind = historyCell(slot.route, sampleRoute(slot.route.origin, sample), pro);
    if (kind === 'locked') return this.locked(slot);
    const answer = await historyOf(slot.route, HISTORY.defaultRange);
    if (asked !== this.asked) return;
    // Locked although asked: the plan or the day's open route changed since.
    if (answer?.locked) return this.locked(slot);
    if (!isOpen(answer)) return this.none(slot);
    // In the box before it draws: the chart measures its width there.
    slot.box.replaceChildren(this.card.root);
    void this.card.show(slot.route, slot.names, kind === 'open');
  }

  private locked(slot: Slot) {
    this.card.hide();
    const card = clone('history-locked-card-template');
    part(card, '.history-route').textContent = fill(this.text.route, slot.names);
    slot.box.replaceChildren(card);
  }

  private none(slot: Slot) {
    this.card.hide();
    const line = document.createElement('p');
    line.className = 'history-none';
    line.textContent = this.text.none;
    slot.box.replaceChildren(line);
  }
}
