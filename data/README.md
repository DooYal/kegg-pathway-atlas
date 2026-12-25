# Reviewable open-map crosswalk

`open-pathway-crosswalk.json` is the only source of KEGG → WikiPathways
correspondences. `scripts/build-data.ts` never creates a fuzzy match on its own;
`scripts/propose-crosswalk.ts` only prints exact normalized-title candidates to
review.

Each entry has:

- `keggId`: an `hsa` pathway in the frozen KEGG human list;
- `wikipathwaysId`: an existing human WikiPathways pathway;
- `basis`: `exact_title` or `reviewed_alias`;
- `note`: why the curatorial decision was made.

Reviewing a candidate means checking:

1. The WikiPathways entry is human (`Homo sapiens`).
2. The titles and stated scope describe the same pathway, allowing only an
   explicit alias such as spelling or punctuation differences.
3. A look at the diagram or description confirms it is not merely a related
   process with a similar name.
4. If a figure is accepted, the page's `open-map` section actually opens and
   the WikiPathways viewer URL resolves.

For each accepted WikiPathways map, `scripts/build-data.ts` also stores the
`hgnc` symbols from `findPathwaysByXref.json` as `geneSymbols` on that map.
Only explicit `hgnc.symbol:*` values are used; free-text `datanodes` labels and
other xrefs are ignored. These are WikiPathways' HGNC annotations, not KEGG's
official gene membership, and are available only for the 40 reviewed open maps.

Reviewers should reject candidates that are only related (for example
ancestor-descendant or same-gene-overlap maps) and record why in the issue or
pull request. Fuzzy similarity, shared gene fraction, and language-model
suggestions do not become evidence on their own.

Refresh workflow:

```bash
npm run data:candidates
npm run data:refresh
npm run data:check
npm test
npm run build
```

The generated snapshot contains the source URLs, retrieval time, content
checksums, and per-preview SHA-256 values. File source licences and boundaries
are described in [../NOTICE.md](../NOTICE.md).

## Chinese display names

`zh-names.json` contains editorial Chinese display names for all six top-level
categories, all subcategories, and all 373 pathways in the frozen snapshot. They
are shown as primary labels in Chinese mode and as secondary labels in English
mode; English KEGG / WikiPathways names remain the canonical source fields.
These are not official KEGG translations. If `data:refresh` adds a new pathway
or classification without a matching Chinese entry, the build fails so the
missing label can be reviewed and added explicitly.
