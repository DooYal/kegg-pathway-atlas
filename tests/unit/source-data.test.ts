import { describe, expect, it } from 'vitest';
import {
  normalizeTitle,
  parseBritePathways,
  parseKeggPathways,
  parseWikipathwaysGeneSymbols,
  sha256,
  slugify,
} from '../../scripts/source-data';

describe('source parsing', () => {
  it('normalizes spelling differences without losing identifiers', () => {
    expect(normalizeTitle('Non-alcoholic fatty liver disease')).toBe(
      normalizeTitle('Nonalcoholic fatty liver disease'),
    );
    expect(normalizeTitle('TGF-beta signaling pathway')).toBe('tgfbetasignalingpathway');
    expect(normalizeTitle('alpha-Linolenic acid metabolism')).toBe(
      'alphalinolenicacidmetabolism',
    );
  });

  it('strips only the human species suffix from KEGG labels', () => {
    const rows = parseKeggPathways(
      'hsa04010\tMAPK signaling pathway - Homo sapiens (human)\n' +
        'hsa00010\tGlycolysis / Gluconeogenesis - Homo sapiens (human)\n',
    );
    expect(rows).toEqual([
      { id: 'hsa04010', code: '04010', name: 'MAPK signaling pathway' },
      { id: 'hsa00010', code: '00010', name: 'Glycolysis / Gluconeogenesis' },
    ]);
  });

  it('extracts category, subcategory and code from the BRITE hierarchy', () => {
    const rows = parseBritePathways(
      JSON.stringify({
        name: 'br08901',
        children: [
          {
            name: 'Metabolism',
            children: [
              {
                name: 'Carbohydrate metabolism',
                children: [{ name: '00010  Glycolysis / Gluconeogenesis' }],
              },
            ],
          },
        ],
      }),
    );
    expect(rows).toEqual([
      {
        code: '00010',
        referenceTitle: 'Glycolysis / Gluconeogenesis',
        categoryName: 'Metabolism',
        subcategoryName: 'Carbohydrate metabolism',
        categoryOrder: 0,
        subcategoryOrder: 0,
      },
    ]);
  });

  it('creates stable category slugs and SHA-256 digests', () => {
    expect(slugify('Cellular community - eukaryotes')).toBe('cellular-community-eukaryotes');
    expect(sha256('atlas')).toHaveLength(64);
    expect(sha256('atlas')).not.toBe(sha256('Atlas'));
  });

  it('extracts only explicit human HGNC symbols from WikiPathways xrefs', () => {
    const genes = parseWikipathwaysGeneSymbols(
      JSON.stringify({
        pathwayInfo: [
          {
            id: 'WP179',
            species: 'Homo sapiens',
            hgnc: 'hgnc.symbol:TP53, hgnc.symbol:CDK2, ncbigene:5580, hgnc.symbol:TP53',
          },
          { id: 'WP1', species: 'Mus musculus', hgnc: 'hgnc.symbol:Trp53' },
        ],
      }),
    );
    expect(genes.get('WP179')).toEqual(['CDK2', 'TP53']);
    expect(genes.has('WP1')).toBe(false);
    expect(() => parseWikipathwaysGeneSymbols(JSON.stringify({ pathwayInfo: [] }))).toThrow();
  });
});
