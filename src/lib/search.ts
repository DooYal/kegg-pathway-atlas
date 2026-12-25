import type { AtlasData, Pathway } from './types';

function fold(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function compact(value: string): string {
  return fold(value).replace(/[^\p{L}\p{N}]+/gu, '');
}

export function geneSymbolsForPathway(pathway: Pathway): string[] {
  return [...new Set(pathway.openMaps.flatMap((map) => map.geneSymbols))];
}

/** Gene symbols from the reviewed open maps that match the query tokens. */
export function matchingGeneSymbols(pathway: Pathway, query: string): string[] {
  const tokens = fold(query)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!tokens.length) return [];
  return geneSymbolsForPathway(pathway)
    .filter((symbol) => {
      const folded = fold(symbol);
      return tokens.every((token) => folded.includes(token));
    })
    .sort();
}

/**
 * Rank by exact IDs, exact HGNC symbols, prefixes, then free-text matches.
 * Gene matches come only from reviewed open maps. The ranking is deterministic
 * so keyboard results never reshuffle between renders.
 */
export function searchPathways(data: AtlasData, query: string): Pathway[] {
  const q = fold(query).trim();
  if (!q) return [];
  const qCompact = compact(q);
  const tokens = q.split(/\s+/).filter(Boolean);
  const categories = new Map(
    data.categories.map((category) => [
      category.id,
      {
        categoryName: category.name,
        categoryNameZh: category.nameZh,
        subcategories: new Map(
          category.subcategories.map((sub) => [sub.id, { name: sub.name, nameZh: sub.nameZh }]),
        ),
      },
    ]),
  );

  const scored = data.pathways.flatMap((pathway) => {
    const id = fold(pathway.id);
    const name = fold(pathway.name);
    const nameZh = fold(pathway.nameZh);
    const category = categories.get(pathway.categoryId);
    const subcategory = category?.subcategories.get(pathway.subcategoryId);
    const genes = geneSymbolsForPathway(pathway).map(fold);
    const haystack = `${id} ${name} ${nameZh} ${category?.categoryName ?? ''} ${
      category?.categoryNameZh ?? ''
    } ${subcategory?.name ?? ''} ${subcategory?.nameZh ?? ''
    } ${pathway.openMaps.map((map) => `${map.id} ${map.title}`).join(' ')} ${genes.join(' ')}`.toLowerCase();
    if (!tokens.every((token) => haystack.includes(token))) return [];
    const exactGene = genes.includes(q);
    const genePrefix = q.length >= 2 && genes.some((symbol) => symbol.startsWith(q));
    let score = 10;
    if (id === q || compact(pathway.id) === qCompact) score = 1000;
    else if (exactGene) score = 900;
    else if (id.startsWith(q) || compact(pathway.id).startsWith(qCompact)) score = 800;
    else if (name.startsWith(q) || nameZh.startsWith(q)) score = 600;
    else if (genePrefix) score = 550;
    else if (name.includes(q) || nameZh.includes(q)) score = 400;
    else if (qCompact && compact(pathway.name).includes(qCompact)) score = 350;
    else if (qCompact && compact(pathway.nameZh).includes(qCompact)) score = 350;
    else if (pathway.openMaps.some((map) => fold(map.id) === q || fold(map.title).includes(q))) {
      score = 300;
    }
    return [{ pathway, score }];
  });

  return scored
    .sort((a, b) => b.score - a.score || a.pathway.id.localeCompare(b.pathway.id))
    .map((entry) => entry.pathway);
}
