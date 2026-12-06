import { describe, expect, it } from 'vitest';
import { CheckedRoutes, needsCheck } from '../src/scripts/booking-check';

const leg = (url?: string) => ({ book: url ? [{ url }] : [] });
const trip = [leg('https://book.example/a'), leg('https://book.example/b')];

describe('booking check', () => {
  it('asks only on a route of two or more flights with a link', () => {
    expect(needsCheck([leg('https://book.example/a')])).toBe(false);
    expect(needsCheck(trip)).toBe(true);
    expect(needsCheck([leg('https://book.example/a'), leg()])).toBe(false);
  });

  it('stops asking once the route is checked, and still asks on another route', () => {
    const checked = new CheckedRoutes();
    expect(checked.asks(trip)).toBe(true);
    checked.mark(trip);
    expect(checked.asks(trip)).toBe(false);
    expect(checked.asks([leg('https://book.example/a'), leg('https://book.example/c')])).toBe(true);
  });
});
