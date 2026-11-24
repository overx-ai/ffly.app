import { clone, part, showText } from './dom';
import type { Place } from './ffly-api';
import { optionParts } from './places';

// A suggestion row of a place field, cloned from PlaceTemplates.astro: shared by the search form and the deals picker.

export interface OptionText {
  lang: string;
  allAirports: string;
  country: (code?: string | null) => string;
}

export function placeOption(place: Place, text: OptionText): HTMLElement {
  const row = clone('place-option-template');
  const parts = optionParts(place, text.lang);
  part(row, '.place-local').textContent = parts.name;
  showText(part(row, '.place-alt'), parts.english);
  const native = part(row, '.place-native');
  showText(native, parts.local?.name ?? '');
  if (parts.local) native.lang = parts.local.lang;
  showText(part(row, '.place-country'), text.country(place.country));
  part(row, '.place-airports').hidden = !parts.allAirports;
  showText(part(row, '.place-all'), parts.allAirports ? text.allAirports : '');
  showText(part(row, '.place-codes'), parts.airports.join(' · '));
  part(row, '.place-code').textContent = place.code;
  return row;
}

export function placeNotice(text: string, icon: boolean): HTMLElement {
  const row = clone('place-notice-template');
  part(row, '.notice-text').textContent = text;
  if (!icon) part(row, 'svg').remove();
  return row;
}
