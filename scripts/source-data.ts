import { createHash } from 'node:crypto';
import type { CrosswalkFile } from '../src/lib/types';

export const SOURCE_URLS = {
  keggList: 'https://rest.kegg.jp/list/pathway/hsa',
  keggBrite: 'https://rest.kegg.jp/get/br:br08901/json',
  wikipathwaysInfo: 'https://www.wikipathways.org/json/getPathwayInfo.json',
} as const;

export interface KeggPathway {
  id: string;
  name: string;
  code: string;
}

export interface BritePathway {
  code: string;
  referenceTitle: string;
  categoryName: string;
  subcategoryName: string;
  categoryOrder: number;
  subcategoryOrder: number;
}

export interface WikipathwaysPathway {
  id: string;
  name: string;
  species: string;
  revision: string;
  url: string;
}

export interface RawSources {
  keggText: string;
  briteText: string;
  wpText: string;
}

export function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

export function normalizeTitle(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '');
}

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function parseKeggPathways(text: string): KeggPathway[] {
  const rows = text
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const tab = line.indexOf('\t');
      if (tab < 0) throw new Error(`Unexpected KEGG row: ${line}`);
      const id = line.slice(0, tab).trim();
      if (!/^hsa\d{5}$/.test(id)) throw new Error(`Unexpected human KEGG pathway id: ${id}`);
      const rawName = line.slice(tab + 1).trim();
      const suffix = ' - Homo sapiens (human)';
      if (!rawName.endsWith(suffix)) throw new Error(`Unexpected KEGG pathway label: ${rawName}`);
      return { id, code: id.slice(3), name: rawName.slice(0, -suffix.length).trim() };
    });
  if (rows.length === 0) throw new Error('KEGG pathway list is empty');
  return rows;
}

export function parseBritePathways(text: string): BritePathway[] {
  const root = JSON.parse(text) as {
    name?: string;
    children?: Array<{ name: string; children?: Array<unknown> }>;
  };
  if (!root.children) throw new Error('KEGG BRITE hierarchy has no children');

  const output: BritePathway[] = [];
  let categoryOrder = 0;
  root.children.forEach((top) => {
    let subcategoryOrder = 0;
    for (const sub of top.children ?? []) {
      const subNode = sub as { name: string; children?: Array<{ name: string }> };
      for (const leaf of subNode.children ?? []) {
        const match = /^(\d{5})\s{2,}(.+)$/.exec(leaf.name);
        if (!match) throw new Error(`Unexpected BRITE leaf: ${leaf.name}`);
        output.push({
          code: match[1],
          referenceTitle: match[2],
          categoryName: top.name,
          subcategoryName: subNode.name,
          categoryOrder,
          subcategoryOrder,
        });
      }
      subcategoryOrder += 1;
    }
    categoryOrder += 1;
  });
  return output;
}

export function parseWikipathwaysInfo(text: string): WikipathwaysPathway[] {
  const json = JSON.parse(text) as {
    pathwayInfo?: Array<{
      id: string;
      name: string;
      species: string;
      revision: string;
      url: string;
    }>;
  };
  if (!json.pathwayInfo) throw new Error('WikiPathways metadata has no pathwayInfo array');
  return json.pathwayInfo.filter((row) => row.species === 'Homo sapiens');
}

export function parseCrosswalk(text: string): CrosswalkFile {
  const parsed = JSON.parse(text.replace(/^\uFEFF/, '')) as CrosswalkFile;
  if (!Array.isArray(parsed.entries)) throw new Error('Crosswalk file has no entries array');
  return parsed;
}

export interface ZhNamesFile {
  reviewedAt: string | null;
  categories: Record<string, string>;
  subcategories: Record<string, string>;
  pathways: Record<string, string>;
}

export function parseZhNames(text: string): ZhNamesFile {
  const parsed = JSON.parse(text.replace(/^\uFEFF/, '')) as ZhNamesFile;
  if (!parsed.categories || !parsed.subcategories || !parsed.pathways) {
    throw new Error('Chinese names file is missing one or more dictionaries');
  }
  return parsed;
}

async function fetchTextOnce(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'DooYal-kegg-pathway-atlas/0.1 (public metadata index)',
      Accept: 'text/plain, application/json;q=0.9, */*;q=0.1',
    },
  });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
  return response.text();
}

export async function fetchText(url: string, attempts = 3): Promise<string> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await fetchTextOnce(url);
    } catch (error) {
      lastError = error;
      if (attempt < attempts) {
        await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`Could not fetch ${url}`);
}

export async function fetchSources(): Promise<RawSources> {
  const [keggText, briteText, wpText] = await Promise.all([
    fetchText(SOURCE_URLS.keggList),
    fetchText(SOURCE_URLS.keggBrite),
    fetchText(SOURCE_URLS.wikipathwaysInfo),
  ]);
  return { keggText, briteText, wpText };
}

export function localDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
