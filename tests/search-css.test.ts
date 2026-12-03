import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Read from disk: vitest turns a `?raw` CSS import into an empty string.
const css = readFileSync(new URL('../src/styles/search.css', import.meta.url), 'utf8');

const positioned = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(([, , body]) => /\bposition:\s*relative\b/.test(body))
  .flatMap(([, selectors]) => selectors.split(',').map((s) => s.trim().replace(/\s+/g, ' ')));

describe('search.css', () => {
  // Bug 006: the leg menu's anchor lives in the results table, outside the form. Unpositioned, its absolute menu
  // opened against the page, a screen away from the "···" button.
  it('positions the leg menu anchor in the results table, not only the form anchors', () => {
    const anchorsResults = (s: string) => /^(\.(search-ui|results|results-table) )?\.(popover-anchor|leg-menu)$/.test(s);
    expect(positioned.filter(anchorsResults)).not.toEqual([]);
  });
});
