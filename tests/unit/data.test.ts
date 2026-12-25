import { describe, expect, it } from 'vitest';
import atlasJson from '../../src/generated/atlas.json';
import { buildAtlasHierarchy } from '../../src/lib/atlas';
import { validateAtlasData } from '../../src/lib/validate';
import type { AtlasData } from '../../src/lib/types';

const data = atlasJson as unknown as AtlasData;

describe('frozen atlas snapshot', () => {
  it('contains the complete T2026-12-25 human snapshot', () => {
    expect(data.meta.snapshotDate).toBe('2026-12-25');
    expect(data.meta.zhNamesReviewedAt).toBe('2026-12-25');
    expect(data.meta.counts).toEqual({
      pathways: 373,
      categories: 6,
      subcategories: 46,
      openMaps: 40,
      mappedPathways: 40,
    });
  });

  it('passes all structural and count invariants', () => {
    expect(validateAtlasData(data)).toEqual([]);
  });

  it('builds one hierarchy containing every pathway exactly once', () => {
    const root = buildAtlasHierarchy(data);
    expect(root.value).toBe(373);
    const leafIds = root
      .descendants()
      .filter((node) => node.data.kind === 'pathway')
      .map((node) => node.data.id);
    expect(new Set(leafIds).size).toBe(373);
    expect(leafIds).toContain('hsa04010');
    expect(leafIds).toContain('hsa00010');
  });

  it('has a reviewed Chinese display name for every pathway and classification', () => {
    expect(data.pathways.every((pathway) => pathway.nameZh.trim().length > 0)).toBe(true);
    expect(data.categories.every((category) => category.nameZh.trim().length > 0)).toBe(true);
    expect(
      data.categories.every((category) =>
        category.subcategories.every((subcategory) => subcategory.nameZh.trim().length > 0),
      ),
    ).toBe(true);
    expect(data.pathways.find((pathway) => pathway.id === 'hsa04010')?.nameZh).toBe('MAPK 信号通路');
  });

  it('has conservative mapping metadata for every open map', () => {
    const mapped = data.pathways.flatMap((pathway) => pathway.openMaps);
    expect(mapped).toHaveLength(40);
    expect(mapped.every((map) => /^WP\d+$/.test(map.id))).toBe(true);
    expect(mapped.every((map) => map.svgSha256.length === 64)).toBe(true);
    expect(mapped.every((map) => map.viewerUrl.includes('pathway-viewer.toolforge.org'))).toBe(true);
  });

  it('stores sorted HGNC symbols for every reviewed open map', () => {
    const maps = data.pathways.flatMap((pathway) => pathway.openMaps);
    expect(maps.every((map) => map.geneSymbols.length > 0)).toBe(true);
    expect(
      maps.every((map) =>
        map.geneSymbols.every(
          (symbol, index) => index === 0 || map.geneSymbols[index - 1] < symbol,
        ),
      ),
    ).toBe(true);
    const cellCycle = data.pathways.find((pathway) => pathway.id === 'hsa04110')?.openMaps[0];
    const cytokine = data.pathways.find((pathway) => pathway.id === 'hsa04060')?.openMaps[0];
    expect(cellCycle?.geneSymbols).toHaveLength(120);
    expect(cellCycle?.geneSymbols).toContain('TP53');
    expect(cytokine?.geneSymbols).toContain('IL6');
    const unique = new Set(maps.flatMap((map) => map.geneSymbols));
    expect(unique.size).toBe(1830);
    expect(unique.has('ncbigene:5580')).toBe(false);
  });
});
