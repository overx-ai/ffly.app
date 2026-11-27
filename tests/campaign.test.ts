import { describe, expect, it } from 'vitest';
import { APP_STORE_URL, campaignUrl } from '../src/app';

describe('campaignUrl', () => {
  it('sends a campaign code to the App Store with pt and ct once the provider token is set', () => {
    expect(campaignUrl('kak-ru-E31', '123456')).toBe(`${APP_STORE_URL}?pt=123456&ct=kak-ru-E31&mt=8`);
  });

  it('falls back to the bare store link without a token or with a malformed code', () => {
    expect(campaignUrl('kak-ru-E31', '')).toBe(APP_STORE_URL);
    expect(campaignUrl('<script>', '123456')).toBe(APP_STORE_URL);
    expect(campaignUrl('x'.repeat(41), '123456')).toBe(APP_STORE_URL);
  });
});
