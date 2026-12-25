import { hierarchy, type HierarchyNode } from 'd3-hierarchy';
import type { AtlasData, Pathway } from './types';

export type AtlasDatumKind = 'root' | 'category' | 'subcategory' | 'pathway';

export interface AtlasDatum {
  id: string;
  kind: AtlasDatumKind;
  name: string;
  nameZh: string | null;
  categoryId: string | null;
  subcategoryId: string | null;
  pathwayId: string | null;
  openMapCount: number;
  children?: AtlasDatum[];
}

export type AtlasHierarchyNode = HierarchyNode<AtlasDatum>;

export function buildAtlasHierarchy(data: AtlasData): AtlasHierarchyNode {
  const root: AtlasDatum = {
    id: 'root',
    kind: 'root',
    name: 'All human KEGG pathways',
    nameZh: null,
    categoryId: null,
    subcategoryId: null,
    pathwayId: null,
    openMapCount: 0,
    children: data.categories.map((category) => ({
      id: category.id,
      kind: 'category',
      name: category.name,
      nameZh: category.nameZh,
      categoryId: category.id,
      subcategoryId: null,
      pathwayId: null,
      openMapCount: 0,
      children: category.subcategories.map((subcategory) => ({
        id: subcategory.id,
        kind: 'subcategory',
        name: subcategory.name,
        nameZh: subcategory.nameZh,
        categoryId: category.id,
        subcategoryId: subcategory.id,
        pathwayId: null,
        openMapCount: 0,
        children: data.pathways
          .filter(
            (pathway) =>
              pathway.categoryId === category.id && pathway.subcategoryId === subcategory.id,
          )
          .map((pathway) => ({
            id: pathway.id,
            kind: 'pathway' as const,
            name: pathway.name,
            nameZh: pathway.nameZh,
            categoryId: category.id,
            subcategoryId: subcategory.id,
            pathwayId: pathway.id,
            openMapCount: pathway.openMaps.length,
          })),
      })),
    })),
  };
  root.children?.forEach((category) => {
    category.children?.forEach((subcategory) => {
      subcategory.children?.sort((a, b) => a.id.localeCompare(b.id));
    });
  });
  const rootNode = hierarchy<AtlasDatum>(root).sum((datum) =>
    datum.kind === 'pathway' ? 1 : 0,
  );
  return rootNode;
}

export function findByPathwayId(
  root: AtlasHierarchyNode,
  pathwayId: string,
): AtlasHierarchyNode | undefined {
  return root.descendants().find((node) => node.data.kind === 'pathway' && node.data.id === pathwayId);
}

export function categoryOfPathway(data: AtlasData, pathway: Pathway) {
  return data.categories.find((category) => category.id === pathway.categoryId);
}
