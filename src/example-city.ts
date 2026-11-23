import STATIC from '../public/places.json';
import type { Place } from './scripts/ffly-api';
import { cityOf, placeName } from './scripts/places';

const PLACES = STATIC.places as Place[];

// A place named in the page's language at build time from the static place list.
export const cityName = (code: string, lang: string, fallback = code) => {
  const place = cityOf(PLACES, code);
  return place ? placeName(place, lang) : fallback;
};

export const exampleCity = (stop: { city: string; code: string }, lang: string) => cityName(stop.code, lang, stop.city);
