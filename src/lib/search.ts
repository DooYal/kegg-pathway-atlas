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

/**
 * Rank by exact IDs first, then prefixes, then free-text matches.
 * The ranking is deterministic so keyboard results never reshuffle between renders.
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
    const haystack = `${id} ${name} ${nameZh} ${category?.categoryName ?? ''} ${
      category?.categoryNameZh ?? ''
    } ${subcategory?.name ?? ''} ${subcategory?.nameZh ?? ''
    } ${pathway.openMaps.map((map) => `${map.id} ${map.title}`).join(' ')}`.toLowerCase();
    if (!tokens.every((token) => haystack.includes(token))) return [];
    let score = 10;
    if (id === q || compact(pathway.id) === qCompact) score = 1000;
    else if (id.startsWith(q) || compact(pathway.id).startsWith(qCompact)) score = 800;
    else if (name.startsWith(q)) score = 600;
    else if (name.includes(q)) score = 400;
    else if (nameZh.startsWith(q)) score = 600;
    else if (nameZh.includes(q)) score = 400;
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
