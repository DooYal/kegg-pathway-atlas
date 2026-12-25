import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { sha256 } from './source-data';
import { validateAtlasData } from '../src/lib/validate';
import type { AtlasData } from '../src/lib/types';

async function main(): Promise<void> {
  const root = process.cwd();
  const file = path.join(root, 'src', 'generated', 'atlas.json');
  const data = JSON.parse(await readFile(file, 'utf8')) as AtlasData;
  const errors = validateAtlasData(data);

  const publicMaps = path.join(root, 'public', 'open-maps');
  const files = new Set((await readdir(publicMaps)).filter((name) => name.endsWith('.svg')));
  const referenced = new Set<string>();

  for (const pathway of data.pathways) {
    for (const map of pathway.openMaps) {
      const fileName = path.basename(map.previewPath);
      referenced.add(fileName);
      if (!files.has(fileName)) {
        errors.push(`Missing open-map preview for ${map.id}: ${map.previewPath}`);
        continue;
      }
      const raw = await readFile(path.join(publicMaps, fileName), 'utf8');
      if (sha256(raw) !== map.svgSha256) {
        errors.push(`Preview checksum differs from its atlas snapshot: ${map.id}`);
      }
      if (!/<svg[\s>]/i.test(raw)) errors.push(`Preview is not an SVG: ${map.id}`);
    }
  }
  for (const fileName of files) {
    if (!referenced.has(fileName)) errors.push(`Stale unreferenced preview: ${fileName}`);
  }

  if (data.meta.counts.openMaps !== data.pathways.reduce((n, p) => n + p.openMaps.length, 0)) {
    errors.push('meta.counts.openMaps does not match embedded maps');
  }
  if (!data.meta.sources.every((source) => /^[a-f0-9]{64}$/.test(source.sha256))) {
    errors.push('Source provenance is missing a SHA-256 checksum');
  }
  if (!data.meta.crosswalkReviewedAt) errors.push('Crosswalk review date is missing');

  if (errors.length) {
    console.error('Atlas snapshot validation failed:');
    for (const error of errors) console.error(` - ${error}`);
    process.exitCode = 1;
    return;
  }
  console.log(
    `Atlas snapshot OK: ${data.pathways.length} pathways, ${data.categories.length} categories, ` +
      `${data.meta.counts.subcategories} subcategories, ${files.size} verified CC0 previews.`,
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});

