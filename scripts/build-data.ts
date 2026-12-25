import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  fetchSources,
  fetchText,
  localDate,
  parseBritePathways,
  parseCrosswalk,
  parseKeggPathways,
  parseWikipathwaysInfo,
  parseWikipathwaysGeneSymbols,
  parseZhNames,
  sha256,
  slugify,
  SOURCE_URLS,
  type BritePathway,
  type ZhNamesFile,
} from './source-data';
import type {
  AtlasData,
  Category,
  CrosswalkFile,
  OpenMap,
  Pathway,
  Subcategory,
} from '../src/lib/types';

const ROOT = process.cwd();
const GENERATED = path.join(ROOT, 'src', 'generated', 'atlas.json');
const PUBLIC_MAPS = path.join(ROOT, 'public', 'open-maps');
const CROSSWALK = path.join(ROOT, 'data', 'open-pathway-crosswalk.json');
const ZH_NAMES = path.join(ROOT, 'data', 'zh-names.json');

async function readCrosswalk(): Promise<CrosswalkFile> {
  try {
    return parseCrosswalk(await readFile(CROSSWALK, 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return { reviewedAt: null, entries: [] };
    }
    throw error;
  }
}

async function readZhNames(): Promise<ZhNamesFile> {
  return parseZhNames(await readFile(ZH_NAMES, 'utf8'));
}

function uniqueBy<T>(values: T[], key: (value: T) => string): T[] {
  const seen = new Set<string>();
  return values.filter((value) => {
    const k = key(value);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

async function downloadSvg(wpId: string): Promise<string> {
  const url = `https://www.wikipathways.org/wikipathways-assets/pathways/${wpId}/${wpId}.svg`;
  const svg = await fetchText(url);
  if (!/<svg[\s>]/i.test(svg)) throw new Error(`WikiPathways did not return an SVG for ${wpId}`);
  await writeFile(path.join(PUBLIC_MAPS, `${wpId}.svg`), svg, 'utf8');
  return sha256(svg);
}

async function main(): Promise<void> {
  const retrievedAt = new Date().toISOString();
  const snapshotDate = localDate();
  console.log('Fetching KEGG PATHWAY, KEGG BRITE and WikiPathways metadata…');
  const [sources, crosswalk, zhNames] = await Promise.all([
    fetchSources(),
    readCrosswalk(),
    readZhNames(),
  ]);
  const kegg = parseKeggPathways(sources.keggText);
  const brite = parseBritePathways(sources.briteText);
  const humanWp = parseWikipathwaysInfo(sources.wpText);
  const wpById = new Map(humanWp.map((row) => [row.id, row]));
  const wpGenes = parseWikipathwaysGeneSymbols(sources.wpXrefsText);

  const briteByCode = new Map(brite.map((row) => [row.code, row]));
  const missing = kegg.filter((row) => !briteByCode.has(row.code));
  if (missing.length > 0) {
    throw new Error(
      `No BRITE classification for ${missing.map((row) => `${row.id} ${row.name}`).join('; ')}. ` +
        'Review the official hierarchy before refreshing.',
    );
  }

  const keggById = new Map(kegg.map((row) => [row.id, row]));
  const pairs = new Set<string>();
  const openMapsByKegg = new Map<string, OpenMap[]>();
  const usedWikipathways = new Map<string, string>();
  for (const entry of crosswalk.entries) {
    const keggRow = keggById.get(entry.keggId);
    if (!keggRow) throw new Error(`Crosswalk references unknown KEGG pathway ${entry.keggId}`);
    const wpRow = wpById.get(entry.wikipathwaysId);
    if (!wpRow) {
      throw new Error(
        `Crosswalk references ${entry.wikipathwaysId}, which is not a current human WikiPathways entry`,
      );
    }
    if (!wpGenes.get(wpRow.id)?.length) {
      throw new Error(`WikiPathways gene xrefs are missing HGNC symbols for ${wpRow.id}`);
    }
    if (!/^WP\d+$/.test(wpRow.id)) throw new Error(`Unexpected WikiPathways id ${wpRow.id}`);
    const pair = `${entry.keggId}:${entry.wikipathwaysId}`;
    if (pairs.has(pair)) throw new Error(`Duplicate crosswalk pair ${pair}`);
    pairs.add(pair);
    const previous = usedWikipathways.get(wpRow.id);
    if (previous && previous !== entry.keggId) {
      throw new Error(
        `WikiPathways ${wpRow.id} is assigned to both ${previous} and ${entry.keggId}; review the crosswalk`,
      );
    }
    usedWikipathways.set(wpRow.id, entry.keggId);
    openMapsByKegg.set(entry.keggId, []);
  }

  await mkdir(PUBLIC_MAPS, { recursive: true });
  await mkdir(path.dirname(GENERATED), { recursive: true });

  const wpIds = [...usedWikipathways.keys()].sort();
  console.log(`Downloading ${wpIds.length} CC0 WikiPathways SVG previews…`);
  const svgHashes = new Map<string, string>();
  for (let cursor = 0; cursor < wpIds.length; cursor += 4) {
    const batch = wpIds.slice(cursor, cursor + 4);
    const results = await Promise.all(batch.map(async (wpId) => [wpId, await downloadSvg(wpId)] as const));
    for (const [wpId, hash] of results) svgHashes.set(wpId, hash);
  }

  for (const entry of crosswalk.entries) {
    const wpRow = wpById.get(entry.wikipathwaysId);
    if (!wpRow) throw new Error(`Missing metadata for ${entry.wikipathwaysId}`);
    const sheet = openMapsByKegg.get(entry.keggId) ?? [];
    sheet.push({
      id: wpRow.id,
      title: wpRow.name,
      revision: wpRow.revision,
      url: `https://www.wikipathways.org/instance/${wpRow.id}`,
      viewerUrl: `https://pathway-viewer.toolforge.org/?id=${wpRow.id}`,
      previewPath: `open-maps/${wpRow.id}.svg`,
      svgSha256: svgHashes.get(wpRow.id) ?? '',
      geneSymbols: wpGenes.get(wpRow.id) ?? [],
    });
    openMapsByKegg.set(entry.keggId, sheet);
  }

  const byCategory = new Map<string, BritePathway[]>();
  for (const row of kegg) {
    const group = briteByCode.get(row.code);
    if (!group) throw new Error(`Unclassified ${row.id}`);
    byCategory.set(group.categoryName, [...(byCategory.get(group.categoryName) ?? []), group]);
  }

  const categoryOrder = uniqueBy(
    brite.filter((row) => byCategory.has(row.categoryName)),
    (row) => row.categoryName,
  ).sort((a, b) => a.categoryOrder - b.categoryOrder);

  const categories: Category[] = categoryOrder.map((briteRow) => {
    const categoryId = slugify(briteRow.categoryName);
    const rows = byCategory.get(briteRow.categoryName) ?? [];
    const subcategoryRows = uniqueBy(rows, (row) => row.subcategoryName).sort(
      (a, b) => a.subcategoryOrder - b.subcategoryOrder,
    );
    const subcategories: Subcategory[] = subcategoryRows.map((row) => {
      const subcategoryId = `${categoryId}--${slugify(row.subcategoryName)}`;
      const count = kegg.filter(
        (entry) =>
          briteByCode.get(entry.code)?.categoryName === briteRow.categoryName &&
          briteByCode.get(entry.code)?.subcategoryName === row.subcategoryName,
      ).length;
      const nameZh = zhNames.subcategories[subcategoryId];
      if (!nameZh) throw new Error(`Missing Chinese name for subcategory ${subcategoryId}`);
      return { id: subcategoryId, name: row.subcategoryName, nameZh, count };
    });
    const nameZh = zhNames.categories[briteRow.categoryName];
    if (!nameZh) throw new Error(`Missing Chinese name for category ${briteRow.categoryName}`);
    return {
      id: categoryId,
      name: briteRow.categoryName,
      nameZh,
      count: rows.length,
      subcategories,
    };
  });

  const subcategoryIdByName = new Map<string, string>();
  for (const category of categories) {
    for (const sub of category.subcategories) {
      subcategoryIdByName.set(`${category.id}::${sub.name}`, sub.id);
    }
  }

  const pathways: Pathway[] = kegg
    .map((row) => {
      const group = briteByCode.get(row.code)!;
      const categoryId = slugify(group.categoryName);
      const subcategoryId = subcategoryIdByName.get(`${categoryId}::${group.subcategoryName}`);
      if (!subcategoryId) throw new Error(`Could not resolve subcategory for ${row.id}`);
      const nameZh = zhNames.pathways[row.id];
      if (!nameZh) throw new Error(`Missing Chinese name for pathway ${row.id}`);
      return {
        id: row.id,
        name: row.name,
        nameZh,
        code: row.code,
        categoryId,
        subcategoryId,
        keggUrl: `https://www.kegg.jp/entry/${row.id}`,
        openMaps: openMapsByKegg.get(row.id) ?? [],
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  const atlas: AtlasData = {
    meta: {
      title: 'Human KEGG Pathway Atlas',
      snapshotDate,
      generatedAt: retrievedAt,
      counts: {
        pathways: pathways.length,
        categories: categories.length,
        subcategories: categories.reduce((sum, category) => sum + category.subcategories.length, 0),
        openMaps: pathways.reduce((sum, pathway) => sum + pathway.openMaps.length, 0),
        mappedPathways: pathways.filter((pathway) => pathway.openMaps.length > 0).length,
      },
      crosswalkReviewedAt: crosswalk.reviewedAt,
      zhNamesReviewedAt: zhNames.reviewedAt,
      sources: [
        {
          name: 'KEGG PATHWAY — human entries',
          url: SOURCE_URLS.keggList,
          retrievedAt,
          sha256: sha256(sources.keggText),
          use: 'KEGG pathway identifiers and official English names only.',
        },
        {
          name: 'KEGG BRITE br08901',
          url: SOURCE_URLS.keggBrite,
          retrievedAt,
          sha256: sha256(sources.briteText),
          use: 'Official pathway classification (category and subcategory names).',
        },
        {
          name: 'WikiPathways pathway metadata',
          url: SOURCE_URLS.wikipathwaysInfo,
          retrievedAt,
          sha256: sha256(sources.wpText),
          use: 'Human open-map titles, identifiers and revision dates for the reviewed crosswalk.',
        },
        {
          name: 'WikiPathways gene xrefs',
          url: SOURCE_URLS.wikipathwaysXrefs,
          retrievedAt,
          sha256: sha256(sources.wpXrefsText),
          use: 'HGNC gene symbols for the reviewed human WikiPathways maps only.',
        },
      ],
    },
    categories,
    pathways,
  };

  await writeFile(GENERATED, `${JSON.stringify(atlas, null, 2)}\n`, 'utf8');

  const expectedSvg = new Set(wpIds.map((id) => `${id}.svg`));
  for (const fileName of await readdir(PUBLIC_MAPS)) {
    if (/^WP\d+\.svg$/.test(fileName) && !expectedSvg.has(fileName)) {
      await unlink(path.join(PUBLIC_MAPS, fileName));
    }
  }

  const uniqueGenes = new Set(
    pathways.flatMap((pathway) => pathway.openMaps.flatMap((map) => map.geneSymbols)),
  );
  console.log(
    `Wrote ${path.relative(ROOT, GENERATED)}: ${pathways.length} pathways, ${categories.length} categories, ` +
      `${atlas.meta.counts.mappedPathways} mapped pathways, ${atlas.meta.counts.openMaps} open maps, ` +
      `${uniqueGenes.size} HGNC gene symbols.`,
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
