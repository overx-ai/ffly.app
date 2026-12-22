import { describe, expect, it, vi } from 'vitest';
import { EVENTS } from '../src/app';
import { analytics, setAnalytics } from '../src/scripts/consent-state';
import { track, trackSearch } from '../src/scripts/track';

const params = { placement: 'results', kind: 'direct', tier: 'free' } as const;

describe('track', () => {
  it('does nothing before Accept has started analytics', () => {
    expect(analytics()).toBeUndefined();
    expect(() => track(EVENTS.book, params)).not.toThrow();
  });

  it('sends the event by beacon once analytics runs, with no city, date, price or account', () => {
    const gtag = vi.fn();
    setAnalytics(gtag);
    track(EVENTS.kit, { placement: 'route', kind: 'hotel', seller: 'Partner', tier: 'pro' });
    expect(gtag).toHaveBeenCalledWith('event', 'kit_click', { placement: 'route', kind: 'hotel', seller: 'Partner', tier: 'pro', transport_type: 'beacon' });
  });

  it('counts an App Store click by its placement alone', () => {
    const gtag = vi.fn();
    setAnalytics(gtag);
    track(EVENTS.store, { placement: 'footer' });
    expect(gtag).toHaveBeenCalledWith('event', 'app_store_click', { placement: 'footer', transport_type: 'beacon' });
  });

  it('counts a new search once, and not the same search sent again', () => {
    const gtag = vi.fn();
    setAnalytics(gtag);
    trackSearch('free', false);
    trackSearch('free', true);
    expect(gtag).toHaveBeenCalledOnce();
    expect(gtag).toHaveBeenCalledWith('event', 'search_started', { placement: 'search', tier: 'free', transport_type: 'beacon' });
  });
});
