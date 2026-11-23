import { describe, expect, it } from 'vitest';
import { APP_SHOTS } from '../src/app';
import { missingShots, shotOf } from '../src/app-shots';

const having = (files: string[]) => (path: string) => files.includes(path);
const all = (lang: string, scene: string) => APP_SHOTS.widths.flatMap((w) => APP_SHOTS.formats.map((f) => `${APP_SHOTS.dir}/${lang}/${scene}-${w}.${f}`));

describe('app screenshots', () => {
  it('uses the language, then English, then none', () => {
    expect(shotOf('de', 'deals', having([...all('de', 'deals'), ...all('en', 'deals')]))?.lang).toBe('de');
    expect(shotOf('de', 'deals', having(all('en', 'deals')))?.lang).toBe('en');
    expect(shotOf('de', 'deals', having(all('de', 'deals').slice(1)))).toBeUndefined();
  });

  it('lists every missing file', () => {
    expect(missingShots(() => false, ['en'])).toHaveLength(APP_SHOTS.scenes.length * APP_SHOTS.widths.length * APP_SHOTS.formats.length);
    expect(missingShots(having(all('en', 'share')), ['en'])).not.toContain(`${APP_SHOTS.dir}/en/share-300.webp`);
  });
});
