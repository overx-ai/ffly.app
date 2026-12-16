// Consumer contract for why a search came back empty and which route avoids bad hours (docs/PINS.md, ffly API 1.27.0,
// spec 023): both answers fit the shapes, and an older answer, which has none of the fields, explains and labels nothing.
import { describe, expect, it } from 'vitest';
import { EMPTY_REASONS, type SearchRequest, type SearchView } from '../../src/scripts/ffly-api';
import { emptyExplanation, routeRows } from '../../src/scripts/results';
import pinned from '../fixtures/ffly-api-1.27/search.schema.json';
import daytime from '../fixtures/ffly-api-1.27/search-daytime.json';
import empty from '../fixtures/ffly-api-1.27/search-empty.json';
import older from '../fixtures/ffly-api-1.12/search-free.json';
import { schemaProblems, type Schema } from './json-schema';

const schemas = pinned.schemas as Record<string, Schema>;
const problems = schemaProblems(schemas);
const format = { name: (code: string) => code, money: (n: number) => `€${n}`, day: (iso: string) => iso, stay: (from: string) => from };
const request: SearchRequest = {
  start: 'SEA',
  ends: ['SEA'],
  cities: ['REK'],
  date_from: '2027-01-10',
  date_to: '2027-01-17',
  min_nights: 2,
  max_nights: 5,
  client_request_id: 'contract',
};
const today = '2026-12-04';

describe('GET /searches/{id} 1.27.0', () => {
  it('has the reasons the site words', () => {
    expect([...EMPTY_REASONS]).toEqual(schemas.EmptyReason.enum);
  });

  it('an empty answer fits the schema and names its leg and nearby windows', () => {
    expect(problems(empty, schemas.SearchView)).toEqual([]);
    expect(emptyExplanation(empty as SearchView, request, today)).toEqual({
      reason: 'no_fares_for_leg',
      leg: { from: 'SEA', to: 'REK' },
      windows: [
        { date_from: '2027-01-14', date_to: '2027-01-21' },
        { date_from: '2027-01-17', date_to: '2027-01-24' },
      ],
    });
  });

  it('a finished answer fits the schema and labels only its full daytime route', () => {
    expect(problems(daytime, schemas.SearchView)).toEqual([]);
    const view = daytime as SearchView;
    expect(routeRows(view, format).rows.map((row) => row.daytime)).toEqual([true, false, undefined]);
    expect(view.insights?.daytime_available).toBe(true);
  });

  it('an unknown reason does not fit', () => {
    expect(problems({ ...empty, empty_reason: 'sold_out' }, schemas.SearchView)).not.toEqual([]);
  });

  it('an older answer explains and labels nothing', () => {
    const view = { ...(older as unknown as SearchView), routes: [] };
    expect(emptyExplanation(view, request, today)).toBeUndefined();
    expect(routeRows(older as unknown as SearchView, format).rows.every((row) => row.daytime === undefined)).toBe(true);
  });
});
