# Why this atlas uses WikiPathways, not KEGG images

Checked: 2026-12-25. This note records the source decision for the public
GitHub Pages deployment. It is a provenance note, not legal advice.

## Decision

The atlas keeps two separate layers:

- KEGG IDs, official English names, and the official hierarchy are used as an
  index, with links back to KEGG entries.
- The 40 displayed pathway diagrams are reviewed, same-title human
  WikiPathways maps redistributed under CC0. They are open alternatives, not
  copies of KEGG maps.

No KEGG map images, KGML, genes, reactions, or compounds are stored in this
repository, and the browser does not call KEGG at runtime.

## Candidates checked

| Candidate | What it is | Licence / boundary | Fit for this public page |
| --- | --- | --- | --- |
| Current site + [WikiPathways](https://www.wikipathways.org/terms.html) | KEGG-ID index plus reviewed open-map alternatives | Site code MIT; WikiPathways content CC0 | Primary. KEGG-ID searchable, static-hostable, bilingual, and redistribution is explicit. Coverage is deliberately honest: 40 of 373 human pathways. |
| [Metabolic Pathway Visualizer](https://github.com/SwapnilGopale/Metabolic-Pathway-Visualizer) | Single-file HTML viewer over the KEGG REST API with zoom/pan | **No licence declared** in the repository; the GitHub API reports no licence and the repository contains no LICENSE file | Do not fork, copy, or redeploy. The README also says its global search uses the public allorigins proxy to bypass CORS. Linking to its existing demo is the only low-risk use. |
| [KEGGemUP](https://bioconductor.org/packages/KEGGemUP/) | Bioconductor R package: KGML → igraph → visNetwork | MIT code; KEGG KGML/map content remains under KEGG terms | Not used. Useful if a maintainer later needs node-level interactive R output and has the necessary KEGG permissions; HTML widgets require an R build step and cannot run inside a GitHub profile README. |
| [BioEMMA](https://github.com/KAVladD/BioEMMA) | Early-stage Python library: KEGG layout → Escher-compatible JSON | MIT code; layout and identifiers still come from KEGG | Not used. Adds a Python/Escher pipeline and no independently reviewed KEGG-ID crosswalk. |
| [kegg-map-kit](https://github.com/qwerty239qwe/kegg-map-kit) | Renders KO-table colours onto KEGG-derived SVG | MIT code; KEGG map data remains KEGG content | Not used. Interaction is mainly hover/link, and the map source has the same boundary as the KEGG viewer. |
| [Escher Maps for BiGG Models](https://github.com/forxhunter/Awesome_visualization_Metabolic_Network) | Escher maps generated for BiGG metabolic models | CC BY 4.0; attribution required | Not in this iteration. Good future candidate for an additional open-map layer, but keyed by BiGG models rather than KEGG pathway IDs. |

## Why the API is not a licence

The [KEGG API manual](https://www.kegg.jp/kegg/rest/keggapi.html) documents
retrieval of pathway images and KGML. Retrieval is an access mechanism, not a
redistribution grant. [KEGG's copyright page](https://www.kegg.jp/kegg/legal.html)
says academic users may freely use the KEGG website, while users who provide
services using KEGG are asked to obtain an academic service provider licence;
non-academic use requires a commercial licence. A mirror or a mirrored image in
a public portfolio repository is therefore not automatically an open asset.

The same distinction applies to tools: an MIT licence on parser code does not
relicense the KEGG content the code parses or renders.

## Why not embed the interactive page in the profile README

GitHub renders profile READMEs through a restricted Markdown/HTML pipeline.
Embedded frames and scripts are not a supported way to host a live application.
The reliable pattern is a static screenshot that links to the GitHub Pages
deployment, where the zoom, pan, search, and other controls actually run.
