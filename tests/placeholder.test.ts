import { describe, expect, it } from 'vitest';
import { blank } from '../src/placeholder';

describe('blank', () => {
  it('holds the width in figure spaces, in words that can wrap', () => {
    expect(blank(12)).toBe(' '.repeat(5) + ' ' + ' '.repeat(5) + ' ' + ' '.repeat(2));
  });

  it('is empty for no width', () => {
    expect(blank(0)).toBe('');
  });
});
