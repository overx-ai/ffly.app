// Consumer contract for the usual price on the price history (docs/PINS.md, ffly API 1.25.0): every point carries the
// departure month's usual price, null before 1.25.0 or with too few days.
import { describe, expect, it } from 'vitest';
import type { RouteHistory } from '../../src/scripts/ffly-api';
import { chartLine, usualRuns } from '../../src/scripts/history-state';
import pinned from '../fixtures/ffly-api-1.25/history.schema.json';
import open from '../fixtures/ffly-api-1.25/history-open.json';
import locked from '../fixtures/ffly-api-1.24/history-locked.json';
import { schemaProblems, type Schema } from './json-schema';

const schemas = pinned.schemas as Record<string, Schema>;
const problems = schemaProblems(schemas);

describe('GET /routes/{origin}/{dest}/history 1.25.0', () => {
  it('requires the usual price on every point, nullable', () => {
    expect(schemas.HistoryPoint.required).toContain('usual_eur');
    expect(problems({ at: '2026-12-03T00:00:00Z', low_eur: 44, usual_eur: null }, schemas.HistoryPoint)).toEqual([]);
  });

  it('an open answer fits the schema and draws the usual line only where it has one', () => {
    expect(problems(open, schemas.RouteHistory)).toEqual([]);
    const runs = usualRuns(chartLine(open as RouteHistory, '1m'));
    expect(runs).toHaveLength(2);
    expect(runs.at(-1)!.at(-1)!.v).toBe(open.points.at(-1)!.usual_eur);
  });

  it('a locked answer still fits and carries nothing', () => {
    expect(problems(locked, schemas.RouteHistory)).toEqual([]);
  });
});
