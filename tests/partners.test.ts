import { afterEach, describe, expect, it, vi } from 'vitest';

const edition = async (origin: string) => {
  vi.resetModules();
  vi.stubEnv('SITE', origin);
  return import('../src/app');
};

afterEach(() => vi.unstubAllEnvs());

describe('partners per edition (spec 027)', () => {
  it('shows no partner offers on ffly.by, and keeps its partner script on every visit', async () => {
    const app = await edition('https://ffly.by');
    expect(app.SHOWS_PARTNER_OFFERS).toBe(false);
    expect(app.AD_NETWORK_SCRIPT).toBe('https://tpembars.com/NjEyMTY3.js?t=612167');
    expect(app.PARTNER_NEEDS_CONSENT).toBe(false);
  });

  it('keeps ffly.app\'s partner script behind consent, and its partner offers', async () => {
    const app = await edition('https://ffly.app');
    expect(app.AD_NETWORK_SCRIPT).toBe('https://tpembars.com/NTgxNDYy.js?t=581462');
    expect(app.PARTNER_NEEDS_CONSENT).toBe(true);
    expect(app.SHOWS_PARTNER_OFFERS).toBe(app.CONTRACT_1_12);
  });
});
