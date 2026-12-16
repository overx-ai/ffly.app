import { DEAL_CITIES, DEAL_DESTINATIONS, DEAL_DESTINATION_ORIGINS, type DealCityCode, type DealDestinationCode, type SeededHubOf } from './app';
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
  lead?: string;
  description: string;
}

// `name` is the place in the nominative, for the crumb and the /deals links: the API's names are the airport's city
// (Denpasar) or its province, never the name a traveller searches for.
export type DealDestinations = Record<DealDestinationCode, DealCityCopy & { name: string }>;

// The cities a destination page opens on in this edition, unless its link names others.
export const DESTINATION_ORIGINS: readonly string[] = DEAL_DESTINATION_ORIGINS[SITE_HOST];

// The type of `deals.cities` in Dict: English's hubs, required in every language, plus any other hub's row, written by
// the language whose host has it (ru, `satisfies DealCitiesOf<'ru'>`).
export type DealCitiesOf<L extends Lang> = Record<SeededHubOf<L>, DealCityCopy>;
export type DealCities = DealCitiesOf<'en'> & Partial<Record<DealCityCode, DealCityCopy>>;

// The `[lang]` route param: absent for the root language, which has no prefix.
const langParam = (lang: Lang) => {
  const prefix = prefixOn(lang);
  return prefix ? { lang: prefix } : {};
};

// getStaticPaths of /deals/{city} and /{prefix}/deals/{city}: seeded hubs only, the slug the lowercase city code.
export const dealCityPaths = (langs: readonly Lang[]) =>
  langs.flatMap((lang) =>
    SEEDED_CITIES.map((city) => ({
      params: { ...langParam(lang), city: city.toLowerCase() },
      props: { lang, city },
    })),
  );

// getStaticPaths of /deals/to/{slug} and /{prefix}/deals/to/{slug}: every destination on every host.
export const dealDestinationPaths = (langs: readonly Lang[]) =>
  langs.flatMap((lang) =>
    DEAL_DESTINATIONS.map(({ code, slug }) => ({
      params: { ...langParam(lang), slug },
      props: { lang, dest: code },
    })),
  );
