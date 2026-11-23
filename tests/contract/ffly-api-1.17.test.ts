// Consumer contract for the deals board (docs/PINS.md, ffly API 1.17.0): the client's types and caps against the published
// GET /deals shapes, and a live answer (2026-11-23, links and carrier replaced) through the board's decisions.
import { describe, expect, it } from 'vitest';
import { DEALS } from '../../src/app';
import { DEAL_TIERS, type DealsView } from '../../src/scripts/ffly-api';
import { boardOf } from '../../src/scripts/deals-state';
import pinned from '../fixtures/ffly-api-1.17/deals.schema.json';
import live from '../fixtures/ffly-api-1.17/deals-ber.json';
import { schemaProblems, type Schema } from './json-schema';

const schemas = pinned.schemas as Record<string, Schema & { enum?: string[] }>;
const problems = schemaProblems(schemas);

describe('GET /deals 1.17.0', () => {
  it('has the tiers and origin cap the site codes against', () => {
    expect([...DEAL_TIERS]).toEqual(schemas.DealTier.enum);
    expect(DEALS.maxOrigins).toBe(schemas.DealAlerts.properties!.origins.maxItems);
    expect(Object.keys(DEALS.tiers)).toEqual(schemas.DealTier.enum);
  });

  it('a live Free answer fits the schema and shows its deals with the locked row', () => {
    expect(problems(live, schemas.DealsView)).toEqual([]);
    const board = boardOf(live as DealsView);
    expect(board.deals.length).toBe(live.deals.length);
    expect(board.locked).toBe(live.locked_count);
    expect(board.empty).toBe(false);
  });
});
