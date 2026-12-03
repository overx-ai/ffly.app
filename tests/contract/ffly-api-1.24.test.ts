// Consumer contract for the price history (docs/PINS.md, ffly API 1.24.0, spec 021): the client's ranges and averages
// against the published shapes, and an open and a locked answer through the chart's decisions.
import { describe, expect, it } from 'vitest';
import { HISTORY } from '../../src/app';
import type { RouteHistory } from '../../src/scripts/ffly-api';
import { chartLine, headlineKey, isOpen } from '../../src/scripts/history-state';
import pinned from '../fixtures/ffly-api-1.24/history.schema.json';
import open from '../fixtures/ffly-api-1.24/history-open.json';
import locked from '../fixtures/ffly-api-1.24/history-locked.json';
import sample from '../fixtures/ffly-api-1.24/sample.json';
import { schemaProblems, type Schema } from './json-schema';

const schemas = pinned.schemas as Record<string, Schema & { enum?: string[] }>;
const problems = schemaProblems(schemas);

describe('GET /routes/{origin}/{dest}/history 1.24.0', () => {
  it('has the ranges and averages the site codes against', () => {
    expect([...HISTORY.ranges]).toEqual(schemas.HistoryRange.enum);
    expect([...HISTORY.headline].sort()).toEqual(Object.keys(schemas.HistoryAverages.properties!).sort());
    expect(Object.values(HISTORY.average).sort()).toEqual([...HISTORY.headline].sort());
  });

  it('an open answer fits the schema and draws a line that ends on today', () => {
    expect(problems(open, schemas.RouteHistory)).toEqual([]);
    const history = open as RouteHistory;
    expect(isOpen(history)).toBe(true);
    expect(chartLine(history, '3m').at(-1)!.v).toBe(history.current_eur);
    expect(headlineKey(history)).toBe('m3');
  });

  it('a locked answer fits the schema and carries nothing to draw', () => {
    expect(problems(locked, schemas.RouteHistory)).toEqual([]);
    expect(locked).toMatchObject({ locked: true, points: [], averages: null, current_eur: null });
    expect(isOpen(locked as RouteHistory)).toBe(false);
  });

  it('the sample names a route', () => {
    expect(problems(sample, schemas.RouteSample)).toEqual([]);
  });
});
