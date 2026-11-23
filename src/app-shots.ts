import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { APP_SHOTS, type AppScene } from './app';
import { DEFAULT_LANG, LANGS, type Lang } from './i18n/locales';

// Build time only. A scene's screenshot in the page's language, else English's, else none (the page then draws an
// empty phone frame). `missingShots` lists every file still to make, so a check can fail on it once they exist.

export type Exists = (publicPath: string) => boolean;

const onDisk: Exists = (publicPath) => existsSync(join(process.cwd(), 'public', publicPath));

const fileOf = (lang: Lang, scene: AppScene, width: number, format: string) =>
  `${APP_SHOTS.dir}/${lang}/${scene}-${width}.${format}`;

const filesOf = (lang: Lang, scene: AppScene) =>
  APP_SHOTS.widths.flatMap((width) => APP_SHOTS.formats.map((format) => fileOf(lang, scene, width, format)));

export interface Shot {
  sources: { type: string; srcset: string }[];
  src: string;
  lang: Lang;
}

export function shotOf(lang: Lang, scene: AppScene, exists: Exists = onDisk): Shot | undefined {
  const from = [lang, DEFAULT_LANG].find((l) => filesOf(l, scene).every(exists));
  if (!from) return undefined;
  return {
    lang: from,
    sources: APP_SHOTS.formats.map((format) => ({
      type: `image/${format}`,
      srcset: APP_SHOTS.widths.map((width) => `${fileOf(from, scene, width, format)} ${width}w`).join(', '),
    })),
    src: fileOf(from, scene, APP_SHOTS.fallbackWidth, APP_SHOTS.formats.at(-1)!),
  };
}

export const missingShots = (exists: Exists = onDisk, langs: readonly Lang[] = LANGS.map((l) => l.code)) =>
  langs.flatMap((lang) => APP_SHOTS.scenes.flatMap((scene) => filesOf(lang, scene))).filter((file) => !exists(file));
