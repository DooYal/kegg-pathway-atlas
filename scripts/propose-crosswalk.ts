import {
  fetchSources,
  normalizeTitle,
  parseKeggPathways,
  parseWikipathwaysInfo,
} from './source-data';

async function main(): Promise<void> {
  const { keggText, wpText } = await fetchSources();
  const kegg = parseKeggPathways(keggText);
  const human = parseWikipathwaysInfo(wpText);

  const byTitle = new Map<string, Array<{ id: string; name: string }>>();
  for (const row of human) {
    const key = normalizeTitle(row.name);
    byTitle.set(key, [...(byTitle.get(key) ?? []), { id: row.id, name: row.name }]);
  }
  const candidates = kegg.flatMap((row) => {
    const matches = byTitle.get(normalizeTitle(row.name)) ?? [];
    return matches.map((match) => ({
      keggId: row.id,
      keggName: row.name,
      wikipathwaysId: match.id,
      wikipathwaysTitle: match.name,
      basis: 'exact_title',
    }));
  });

  console.log(
    JSON.stringify(
      {
        note: 'Candidates only. Review species, scope and participants before adding to data/open-pathway-crosswalk.json.',
        count: candidates.length,
        candidates,
      },
      null,
      2,
    ),
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});

