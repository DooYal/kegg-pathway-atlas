import { describe, expect, it } from 'vitest';
import atlasJson from '../../src/generated/atlas.json';
import { matchingGeneSymbols, searchPathways } from '../../src/lib/search';
import type { AtlasData } from '../../src/lib/types';

const data = atlasJson as unknown as AtlasData;

describe('searchPathways', () => {
  it('puts an exact ID first', () => {
    const results = searchPathways(data, 'hsa04010');
    expect(results[0]?.id).toBe('hsa04010');
    expect(results[0]?.name).toBe('MAPK signaling pathway');
  });

  it('finds a pathway by an English name fragment', () => {
    const results = searchPathways(data, 'glycolysis');
    expect(results.some((pathway) => pathway.id === 'hsa00010')).toBe(true);
  });

  it('accepts short ID fragments and case-insensitive names', () => {
    expect(searchPathways(data, '04010')[0]?.id).toBe('hsa04010');
    expect(searchPathways(data, 'mApK')[0]?.id).toBe('hsa04010');
  });

  it('can search across Chinese category names', () => {
    const results = searchPathways(data, '环境信息处理');
    expect(results.length).toBeGreaterThan(20);
    expect(results.every((pathway) => pathway.categoryId === 'environmental-information-processing')).toBe(
      true,
    );
  });

  it('finds a pathway by its localized name in Chinese', () => {
    const results = searchPathways(data, '糖酵解');
    expect(results[0]?.id).toBe('hsa00010');
    expect(searchPathways(data, '细胞因子-细胞因子受体相互作用')[0]?.id).toBe('hsa04060');
  });

  it('finds pathways by a verified open-map ID', () => {
    expect(searchPathways(data, 'WP5473').some((pathway) => pathway.id === 'hsa04060')).toBe(true);
  });

  it('finds multiple reviewed pathways by an exact HGNC symbol', () => {
    const results = searchPathways(data, 'tp53');
    expect(results).toHaveLength(8);
    expect(results[0]?.id).toBe('hsa04110');
    expect(results.map((pathway) => pathway.id)).toContain('hsa04210');
  });

  it('finds the expected small set of pathways for CDK2', () => {
    expect(searchPathways(data, 'CDK2').map((pathway) => pathway.id)).toEqual([
      'hsa03030',
      'hsa04110',
      'hsa05222',
    ]);
  });

  it('reports which open-map genes produced a hit', () => {
    const cellCycle = data.pathways.find((pathway) => pathway.id === 'hsa04110');
    if (!cellCycle) throw new Error('Missing hsa04110 fixture');
    expect(matchingGeneSymbols(cellCycle, 'tp53')).toEqual(['TP53']);
    expect(matchingGeneSymbols(cellCycle, 'not-a-gene')).toEqual([]);
  });

  it('returns an empty list for an empty or unknown query', () => {
    expect(searchPathways(data, '   ')).toEqual([]);
    expect(searchPathways(data, 'definitely not a pathway')).toEqual([]);
  });

  it('returns every match without duplicates', () => {
    const results = searchPathways(data, 'human');
    expect(new Set(results.map((pathway) => pathway.id)).size).toBe(results.length);
  });
});
