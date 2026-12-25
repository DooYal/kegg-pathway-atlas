# Data, attribution, and reuse

This repository's code and original interface are licensed under the MIT License
in [LICENSE](LICENSE). Third-party databases and their content are not relicensed
by that file.

## KEGG

KEGG is an original database product of Kanehisa Laboratories. This project uses
only:

- human pathway identifiers and official English names from
  `https://rest.kegg.jp/list/pathway/hsa`;
- top-level and second-level pathway category names from KEGG BRITE `br08901`.

No KEGG pathway map images, KGML, gene links, compounds, reactions, or other
entry content are redistributed. There is no runtime KEGG API call. KEGG
identifiers and names are used for indexing, identification, and linking to the
official entry. The [KEGG copyright and disclaimer](https://www.kegg.jp/kegg/legal.html)
applies to KEGG. This site is independent and is not affiliated with or endorsed
by Kanehisa Laboratories.

The Chinese pathway, category, and subcategory display names in
`data/zh-names.json` are editorial translations maintained for this project;
they are not official KEGG translations and do not alter the official English
source names in the snapshot.

Calling the R/Bioconductor `pathview` package's `pathview()` function can
download and locally render KEGG maps, but using a downloader does not grant
redistribution rights or change KEGG's terms. It is not used for the public
open-map layer here.

If you plan to reuse this project in a commercial or service-provider context,
review KEGG's terms yourself or contact Pathway Solutions.

## WikiPathways

The state snapshots under `public/open-maps/` are WikiPathways pathway SVGs,
stored unmodified except for the original file. WikiPathways content is covered
by the [Creative Commons CC0 1.0 waiver](https://creativecommons.org/publicdomain/zero/1.0/);
its [terms of use](https://www.wikipathways.org/terms.html) welcome attribution.
We credit WikiPathways and the individual pathway authors on the source pages.
These diagrams are open models, not KEGG pathway maps, and are not presented as
exact or exhaustive equivalents.

The SVGs' current sources, pathway revisions, and SHA-256 checksums are in
`src/generated/atlas.json`; the reviewed crosswalk is
`data/open-pathway-crosswalk.json`.

The `geneSymbols` attached to those reviewed open maps are HGNC symbols parsed
from WikiPathways' `findPathwaysByXref.json` (`hgnc.symbol:*`), also CC0.
They describe genes recorded by the WikiPathways open map, not KEGG's official
gene membership; no KEGG gene–pathway links are used.

## Sources in this snapshot

| Source | URL | Use |
| --- | --- | --- |
| KEGG PATHWAY human list | <https://rest.kegg.jp/list/pathway/hsa> | IDs and official names |
| KEGG BRITE br08901 | <https://rest.kegg.jp/get/br:br08901/json> | Official category and subcategory names |
| WikiPathways pathway metadata | <https://www.wikipathways.org/json/getPathwayInfo.json> | Human open-map titles, IDs, and revisions |
| WikiPathways gene xrefs | <https://www.wikipathways.org/json/findPathwaysByXref.json> | HGNC gene symbols for the reviewed open maps only |

The exact retrieval timestamp and checksums for this snapshot are in the
generated atlas metadata. That metadata is the authoritative record if the live
sources change later.

## No endorsement

This is an independent public index. It is not affiliated with, sponsored by,
or endorsed by KEGG, Kanehisa Laboratories, or WikiPathways.
