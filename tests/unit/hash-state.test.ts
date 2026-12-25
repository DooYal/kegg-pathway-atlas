import { describe, expect, it } from 'vitest';
import { hashForPathway, parsePathwayHash } from '../../src/lib/hash-state';

const ids = new Set(['hsa04010', 'hsa00010']);

describe('pathway hash state', () => {
  it('round-trips a valid pathway id', () => {
    expect(parsePathwayHash(hashForPathway('hsa04010'), ids)).toEqual({
      raw: 'hsa04010',
      id: 'hsa04010',
      valid: true,
    });
  });

  it('treats an empty hash as the unfiltered home state', () => {
    expect(parsePathwayHash('', ids)).toEqual({ raw: '', id: null, valid: true });
    expect(parsePathwayHash('#', ids)).toEqual({ raw: '', id: null, valid: true });
  });

  it('flags an unknown id without treating it as selected', () => {
    expect(parsePathwayHash('#hsa99999', ids)).toEqual({
      raw: 'hsa99999',
      id: null,
      valid: false,
    });
  });

  it('normalizes an uppercase id and URL encoding', () => {
    expect(parsePathwayHash('#HSA04010', ids).id).toBe('hsa04010');
    expect(parsePathwayHash('#hsa04010%20', ids).id).toBe('hsa04010');
  });

  it('does not throw on malformed percent-encoding', () => {
    expect(parsePathwayHash('#%E0%A4%A', ids)).toMatchObject({ id: null, valid: false });
  });
});

