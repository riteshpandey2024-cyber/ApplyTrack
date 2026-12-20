import { describe, expect, it } from 'vitest';
import { toActivityBuckets } from './activity';

describe('toActivityBuckets', () => {
  it('maps API weeks to chart rows in the same order', () => {
    const rows = toActivityBuckets([
      { weekStart: '2026-11-22T00:00:00.000Z', count: 0 },
      { weekStart: '2026-11-29T00:00:00.000Z', count: 4 },
    ]);
    expect(rows).toEqual([
      { label: '22 Nov', count: 0 },
      { label: '29 Nov', count: 4 },
    ]);
  });

  it('returns an empty list when the API sends no activity', () => {
    expect(toActivityBuckets(undefined)).toEqual([]);
  });
});
