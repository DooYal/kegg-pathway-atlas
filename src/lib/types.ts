export interface OpenMap {
  id: string;
  title: string;
  revision: string;
  url: string;
  viewerUrl: string;
  previewPath: string;
  svgSha256: string;
  geneSymbols: string[];
}

export interface Pathway {
  id: string;
  name: string;
  nameZh: string;
  code: string;
  categoryId: string;
  subcategoryId: string;
  keggUrl: string;
  openMaps: OpenMap[];
}

export interface Subcategory {
  id: string;
  name: string;
  nameZh: string;
  count: number;
}

export interface Category {
  id: string;
  name: string;
  nameZh: string;
  count: number;
  subcategories: Subcategory[];
}

export interface SourceProvenance {
  name: string;
  url: string;
  retrievedAt: string;
  sha256: string;
  use: string;
}

export interface AtlasMeta {
  title: string;
  snapshotDate: string;
  generatedAt: string;
  counts: {
    pathways: number;
    categories: number;
    subcategories: number;
    openMaps: number;
    mappedPathways: number;
  };
  crosswalkReviewedAt: string | null;
  zhNamesReviewedAt: string | null;
  sources: SourceProvenance[];
}

export interface AtlasData {
  meta: AtlasMeta;
  categories: Category[];
  pathways: Pathway[];
}

export interface CrosswalkEntry {
  keggId: string;
  wikipathwaysId: string;
  basis: 'exact_title' | 'reviewed_alias';
  note?: string;
}

export interface CrosswalkFile {
  reviewedAt: string | null;
  entries: CrosswalkEntry[];
}
