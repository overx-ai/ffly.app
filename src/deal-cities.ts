import { DEAL_CITIES, type DealCityCode, type SeededHubOf } from './app';
import { type Host, type Lang } from './i18n/locales';
import { SITE_HOST, prefixOn } from './site';

const isHere = (hosts: readonly Host[]) => hosts.includes(SITE_HOST);

// The hubs with a page in this edition: ffly.app has no page for ffly.by's own hubs (spec 025). A host's own hubs come
// first (Minsk to Sochi on ffly.by), then the ones every host shares.
export const SEEDED_CITIES: DealCityCode[] = DEAL_CITIES.filter((c) => c.seeded && isHere(c.hosts))
  .sort((a, b) => a.hosts.length - b.hosts.length)
  .map((c) => c.code);

export interface DealCityCopy {
  title: string;
  h1: string;
  description: string;
}

// The type of `deals.cities` in Dict: English's hubs, required in every language, plus any other hub's row, written by
// the language whose host has it (ru, `satisfies DealCitiesOf<'ru'>`).
export type DealCitiesOf<L extends Lang> = Record<SeededHubOf<L>, DealCityCopy>;
export type DealCities = DealCitiesOf<'en'> & Partial<Record<DealCityCode, DealCityCopy>>;

// getStaticPaths of /deals/{city} and /{prefix}/deals/{city}: seeded hubs only, the slug the lowercase city code.
export const dealCityPaths = (langs: readonly Lang[]) =>
  langs.flatMap((lang) =>
    SEEDED_CITIES.map((city) => ({
      params: { ...(prefixOn(lang) ? { lang: prefixOn(lang) } : {}), city: city.toLowerCase() },
      props: { lang, city },
    })),
  );
