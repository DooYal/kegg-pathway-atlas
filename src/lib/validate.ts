import type { AtlasData } from './types';

export function validateAtlasData(data: AtlasData): string[] {
  const errors: string[] = [];
  const pathwayIds = new Set<string>();
  const categoryIds = new Set<string>();
  const subcategoryIds = new Set<string>();
  const openMapIds = new Set<string>();

  if (data.pathways.length === 0) errors.push('No pathways');
  if (data.categories.length === 0) errors.push('No categories');

  for (const pathway of data.pathways) {
    if (!/^hsa\d{5}$/.test(pathway.id)) errors.push(`Bad pathway id: ${pathway.id}`);
    if (pathwayIds.has(pathway.id)) errors.push(`Duplicate pathway id: ${pathway.id}`);
    pathwayIds.add(pathway.id);
    if (!pathway.name.trim()) errors.push(`Blank name: ${pathway.id}`);
    if (!pathway.nameZh?.trim()) errors.push(`Blank Chinese name: ${pathway.id}`);
    if (!pathway.keggUrl.endsWith(`/${pathway.id}`)) errors.push(`Unexpected KEGG URL: ${pathway.id}`);
    if (!pathway.openMaps.length) continue;
    for (const map of pathway.openMaps) {
      if (!/^WP\d+$/.test(map.id)) errors.push(`Bad WikiPathways id: ${map.id}`);
      if (!map.title.trim()) errors.push(`Blank WikiPathways title: ${map.id}`);
      if (!map.previewPath.endsWith(`/${map.id}.svg`)) errors.push(`Bad preview path: ${map.id}`);
      if (!Array.isArray(map.geneSymbols) || map.geneSymbols.length === 0) {
        errors.push(`Open map has no HGNC gene symbols: ${map.id}`);
      } else {
        const uniqueGenes = new Set(map.geneSymbols);
        if (uniqueGenes.size !== map.geneSymbols.length) {
          errors.push(`Duplicate gene symbol on open map: ${map.id}`);
        }
        if (map.geneSymbols.some((symbol) => !symbol.trim() || /\s/.test(symbol))) {
          errors.push(`Invalid gene symbol on open map: ${map.id}`);
        }
        if (map.geneSymbols.some((symbol, index) => index > 0 && map.geneSymbols[index - 1] > symbol)) {
          errors.push(`Unsorted gene symbols on open map: ${map.id}`);
        }
      }
      if (openMapIds.has(map.id)) errors.push(`Open map shown twice: ${map.id}`);
      openMapIds.add(map.id);
    }
  }

  let subcategoryCount = 0;
  let categoryCount = 0;
  for (const category of data.categories) {
    if (categoryIds.has(category.id)) errors.push(`Duplicate category id: ${category.id}`);
    categoryIds.add(category.id);
    if (!category.nameZh?.trim()) errors.push(`Blank Chinese category: ${category.id}`);
    const pathsInCategory = data.pathways.filter((pathway) => pathway.categoryId === category.id);
    if (pathsInCategory.length !== category.count) {
      errors.push(`Category count mismatch: ${category.id}`);
    }
    categoryCount += category.count;
    if (category.subcategories.length === 0) errors.push(`Empty category: ${category.id}`);
    let subCount = 0;
    for (const subcategory of category.subcategories) {
      subcategoryCount += 1;
      if (!subcategory.nameZh?.trim()) {
        errors.push(`Blank Chinese subcategory: ${subcategory.id}`);
      }
      if (!subcategory.id.startsWith(`${category.id}--`)) {
        errors.push(`Subcategory id does not belong to its category: ${subcategory.id}`);
      }
      if (subcategoryIds.has(subcategory.id)) errors.push(`Duplicate subcategory id: ${subcategory.id}`);
      subcategoryIds.add(subcategory.id);
      const pathsInSubcategory = data.pathways.filter(
        (pathway) => pathway.subcategoryId === subcategory.id,
      );
      if (pathsInSubcategory.length !== subcategory.count) {
        errors.push(`Subcategory count mismatch: ${subcategory.id}`);
      }
      if (pathsInSubcategory.some((pathway) => pathway.categoryId !== category.id)) {
        errors.push(`Pathway category and subcategory disagree: ${subcategory.id}`);
      }
      subCount += subcategory.count;
    }
    if (subCount !== category.count) errors.push(`Subcategory totals disagree: ${category.id}`);
  }
  if (categoryCount !== data.pathways.length) errors.push('Category totals do not match pathway total');
  for (const pathway of data.pathways) {
    if (!categoryIds.has(pathway.categoryId)) errors.push(`Unknown category on ${pathway.id}`);
    if (!subcategoryIds.has(pathway.subcategoryId)) errors.push(`Unknown subcategory on ${pathway.id}`);
  }

  const mapped = data.pathways.filter((pathway) => pathway.openMaps.length > 0).length;
  const expected = {
    pathways: data.pathways.length,
    categories: data.categories.length,
    subcategories: subcategoryCount,
    openMaps: openMapIds.size,
    mappedPathways: mapped,
  };
  for (const [key, value] of Object.entries(expected) as Array<
    [keyof typeof expected, number]
  >) {
    if (data.meta.counts[key] !== value) errors.push(`meta.counts.${key} is stale`);
  }
  return errors;
}
