export const locales = ['zh', 'en'] as const;
export type Locale = (typeof locales)[number];

export function isLocale(value: string | null): value is Locale {
  return value === 'zh' || value === 'en';
}

const zh = {
  skipLink: '跳到主要内容',
  h1Html: '人类<span>通路</span>图谱',
  dek: '所有人类 KEGG 通路，在一张可以放大的图里。点一条 ID，看它所在的脉络，再沿着开放图谱继续读下去。',
  docTitleHome: '人类通路图谱 · Human KEGG Pathway Atlas',
  docTitleSelected: '{id} · {name} — 人类通路图谱',
  metaDescription:
    '一张可探索的人类 KEGG 通路全景图。按 ID 搜索或点击扇区高亮通路，并查看经核验的 WikiPathways 开放图谱。',
  languageAria: '界面语言',
  ledgerAria: '数据概览',
  statPathwaysLabel: '通路',
  statPathwaysUnit: '条通路',
  statOpenMapsLabel: '开放图谱',
  statOpenNote: '覆盖 {mapped} 条通路',
  statSnapshotLabel: '快照',
  statSnapshotUnit: '数据快照',
  explorerHeading: '交互式通路全景图',
  searchLabel: '搜索通路',
  searchPlaceholder: '输入 hsa04010、通路名或 TP53',
  searchClearAria: '清空搜索',
  searchHint:
    '也可以输入名称，或开放图里的基因符号（如 TP53、CDK2）；中文名也可以，如 “糖酵解”',
  searchResultsAria: '搜索匹配的通路',
  searchNoMatches: '没有匹配“{query}”',
  searchEmptyHint:
    '试试完整 ID，如 hsa04010，或英文、中文名称片段。基因符号只覆盖已核验的开放图。',
  searchStatus: '{count} 条匹配 · ↑↓ 选择 · Enter 打开',
  searchResultOpenMap: ' · 开放图谱',
  searchResultGeneMatch: '基因匹配 {genes}',
  openIndex: '全部索引',
  resetView: '重置视图',
  chartTitle: '人类 KEGG 通路层次关系图',
  chartDesc:
    '从圆心向外分为一级分类、二级分类和通路三层扇区。可用旁边的搜索框或全部索引进行键盘操作。',
  scopeAll: '全部',
  scopeNavAria: '当前图谱层级',
  zoomGroupAria: '图谱缩放控制',
  zoomInAria: '放大图谱',
  zoomOutAria: '缩小图谱',
  resetZoomAria: '恢复图谱缩放',
  gestureNote: '拖动平移 · 滚轮缩放 · 点击扇区放大',
  figureCaptionHtml:
    '从内到外依次是一级分类、二级分类与通路。<b>外缘墨线</b>标记已有经验证开放图谱的通路。',
  legendTitleHtml: '六类脉络 <small>／ top-level categories</small>',
  legendKey: '外缘墨线＝有开放图谱',
  detailPanelAria: '当前通路详情',
  footerDataTitle: '数据边界',
  footerDataText:
    'KEGG 只用于 pathway ID、名称与官方分类。原图、KGML、基因与反应均不在此站再分发。',
  footerDataButton: '数据与方法 ↗',
  footerOpenTitle: '开放图谱',
  footerOpenText:
    '站内通路图来自 WikiPathways，内容采用 CC0。它们是可能有用的替代视图，不是 KEGG 原图的等价复刻。',
  footerAboutTitle: '关于',
  footerAboutText:
    '为所有对生命网络好奇的人而作。由 Deepseek 维护，与 KEGG 或 WikiPathways 均无隶属或背书关系。',
  footerSourceLink: '源码仓库 ↗',
  indexKicker: 'INDEX / 全部通路',
  indexTitle: '把 {count} 个 ID 摊开看',
  indexSub: '按分类排列。点击任意一条即可回到图谱并定位。',
  closeIndexAria: '关闭全部索引',
  indexFilterLabel: '筛选索引',
  indexFilterPlaceholder: 'ID、名称或分类',
  closeMapAria: '关闭开放图谱',
  mapViewportAria: '开放图谱交互查看区，可拖动平移、缩放',
  mapZoomGroupAria: '开放图谱缩放',
  mapZoomOut: '缩小开放图谱',
  mapZoomIn: '放大开放图谱',
  mapZoomValueAria: '当前缩放比例',
  mapZoomFit: '适应窗口大小',
  mapZoomHint: '拖动平移 · Ctrl/⌘ + 滚轮缩放 · +/− 键缩放 · 0 适应窗口 · 方向键平移',
  mapLoadError: '开放图谱加载失败。请使用下方的 WikiPathways 链接查看。',
  mapFooterHtml:
    '<span class="license-mark">CC0</span> WikiPathways 内容可再分发；这不是 KEGG 原图。需要节点级信息或 WikiPathways 原生交互时，请打开 WikiPathways。',
  mapSourceLink: '在 WikiPathways 查看 ↗',
  geneListSummary: '开放图中的基因 · {count}',
  geneListNote:
    '基因符号来自 WikiPathways 开放图的 HGNC 注释，不是 KEGG 官方基因集。点击一个基因可查找其他含它的开放图通路。',
  geneSearchAria: '用基因 {gene} 搜索开放图谱',
  sourcesKicker: 'METHODS / 数据与方法',
  sourcesTitle: '这张图是怎么来的',
  sourcesSub: '数据快照、映射规则和再分发边界。',
  closeSourcesAria: '关闭数据与方法',
  centerRootEyebrow: 'HUMAN PATHWAYS',
  centerSelectedEyebrow: 'SELECTED / 当前通路',
  centerCategoryEyebrow: 'CATEGORY / 当前分类',
  centerSubcategoryEyebrow: 'FOCUS / {category}',
  centerRootLabel: '条人类 KEGG 通路',
  centerRootHint: '点击分类放大',
  centerSelectedHint: 'Esc 取消选择',
  centerFocusHint: '回到完整全景',
  announceSelected: '{id}，{name}，已选中',
  announceCleared: '已取消选中',
  announceReset: '已回到完整全景',
  copyLink: '复制本页链接',
  copied: '已复制 ✓',
  copyFailed: '复制失败，请复制地址栏',
  copySuccessAnnounce: '链接已复制',
  copyFailAnnounce: '复制失败，请从地址栏复制',
  homeKicker: 'FIELD NOTES / 从这里开始',
  homeTitle: '从一条 ID 开始。',
  homeIntro:
    '把鼠标放在扇区上看名字，点一下进入它的分类；也可以把已知的 ID 直接敲进搜索框。',
  homeStep1Title: '输入一个 ID',
  homeStep1Body:
    '试试 <code>hsa04010</code>。选中的通路会留在原处，其余扇区退到纸面后面。',
  homeStep2Title: '沿着分类漫游',
  homeStep2Body:
    '点击扇区放大一层；点击中心或“重置视图”回到完整的 {pathways} 条通路。',
  homeStep3Title: '继续看开放图谱',
  homeStep3Body:
    '目前有 {mapped} 条通路映射到 {openMaps} 张经核验的 WikiPathways 图，其余仍可定位并提供 KEGG 外链。',
  homeNoteHtml:
    '<strong>为什么不是 KEGG 原图？</strong> KEGG 的图面不能再分发；这里只使用公开的 ID、名称与分类。站内图谱来自 WikiPathways 的 CC0 内容，可能是不同的模型，不宣称与 KEGG 逐节点等价。',
  detailKicker: 'SELECTED PATHWAY / 当前通路',
  detailLede: 'Homo sapiens · KEGG 参考通路 · 快照 {date}',
  detailKeggLink: '在 KEGG 查看官方条目',
  detailOpenHeading: '开放图谱',
  detailVerified: '已核验映射',
  detailNoLooseMatch: '不把相似当同名',
  detailNoMapTitle: '暂无经验证的开放图谱',
  detailNoMapBody:
    '这条通路仍可以在总览中定位。只有标题、物种与范围核对过之后才会展示 WikiPathways 的图，以免把相似模型误当成同一条通路。',
  detailFootnote:
    'KEGG 名称与 ID 仅作索引；站内地图是开放许可的替代视图，完整性和范围可能与 KEGG 原图不同。',
  mapImageAlt: 'WikiPathways 通路图：{title}',
  zoomPreviewShort: '⤢ 放大预览',
  openLargePreview: '打开大图',
  interactiveView: '交互查看 ↗',
  mapMeta: '{wp} · 修订 {revision} · 对应 {id} {name}',
  revision: '修订 {revision}',
  mapFooterCredit: 'WikiPathways · CC0',
  ccc0: 'CC0',
  indexGroupCount: '{count}',
  tooltipCategory: '分类',
  tooltipSubcategory: '子分类',
  tooltipPathways: '{count} 条通路',
  tooltipClickZoom: '点击放大',
  tooltipVerified: '有经验证的开放图谱',
  tooltipKeggOnly: '仅 KEGG 外链',
  noticeUnknown:
    '没有找到通路“{raw}”。它可能已从本次快照中移除，或链接拼写有误。',
  sourcesSnapshotHeading: '发布快照',
  sourcesSnapshotBody:
    '本页固定使用 {date} 抓取的数据快照：{pathways} 条人类 KEGG pathway、{categories} 个一级分类、{subcategories} 个二级分类、{openMaps} 张开放图谱，覆盖 {mappedPathways} 条通路。',
  sourcesMadeHeading: '做了什么',
  sourcesMade1:
    '从 KEGG PATHWAY 的 hsa 清单取全部 ID 与官方英文名；从 KEGG BRITE br08901 取官方分类。',
  sourcesMade2:
    '用去重音、忽略大小写和标点后的同名标题找出 WikiPathways 候选；只有经过人工浏览核对的同名或明确别名才会进入映射。',
  sourcesMade3:
    '把映射到的 WikiPathways 图（CC0）作为本地 SVG 快照存入站点，并显示其 ID 与修订日期。',
  sourcesNotHeading: '没有做什么',
  sourcesNotBody:
    '不复制或重绘 KEGG 通路原图、KGML、基因或反应条目，也不在浏览器里实时查询这些数据库。WikiPathways 图是开放许可的替代视图，不是 KEGG 原图的等价复刻；没有已验证映射的通路会明确标出，不能用模糊相似度冒充同一条通路。',
  sourcesChecksHeading: '来源与校验和',
  sourcesReview:
    '映射审阅日期：{crosswalkDate}；中文名称核对日期：{zhDate}。人工映射、中文名称表与脚本都放在<a href="{repo}" target="_blank" rel="noopener noreferrer">公开仓库</a>，可供复核和纠错。',
  sourceUseKegg: '仅取通路 ID 与官方英文名。',
  sourceUseBrite: '仅取官方分类（一级与二级分类名称）。',
  sourceUseWp: '取通路标题、ID 与修订日期，供人工复核的对应表。',
  sourceUseWpGenes: '仅取已核验开放图的 HGNC 基因符号。',
  sourcesLicenceHeading: '许可证',
  sourcesLicenceKegg:
    'KEGG 的名称与 ID 在索引与识别用途下引用，KEGG 的<a href="https://www.kegg.jp/kegg/legal.html" target="_blank" rel="noopener noreferrer">使用条款</a>仍适用于 KEGG。',
  sourcesLicenceWp:
    '站内开放图谱来自 <a href="https://www.wikipathways.org/" target="_blank" rel="noopener noreferrer">WikiPathways</a>，按其<a href="https://www.wikipathways.org/terms.html" target="_blank" rel="noopener noreferrer">条款</a>以 CC0 再分发；引用 WikiPathways 是社区规范，不表示其背书。',
  sourcesIssue:
    '发现问题或有更准确的开放图谱对应，欢迎在<a href="{repo}/issues" target="_blank" rel="noopener noreferrer">仓库 issue</a> 提出。这个站点与 KEGG 或 WikiPathways 都没有隶属或背书关系。',
} as const;

export type MessageKey = keyof typeof zh;

const en: Record<MessageKey, string> = {
  skipLink: 'Skip to main content',
  h1Html: 'Human <span>Pathway</span> Atlas',
  dek: 'Every human KEGG pathway, gathered into one map you can explore. Click an ID to see its place in the network—then follow an open-license map further.',
  docTitleHome: 'Human KEGG Pathway Atlas · 人类通路图谱',
  docTitleSelected: '{id} · {name} — Human KEGG Pathway Atlas',
  metaDescription:
    'An explorable atlas of every human KEGG pathway. Search or click an ID to highlight it, then open a reviewed WikiPathways map.',
  languageAria: 'Interface language',
  ledgerAria: 'Atlas at a glance',
  statPathwaysLabel: 'Pathways',
  statPathwaysUnit: 'pathways',
  statOpenMapsLabel: 'Open maps',
  statOpenNote: 'covering {mapped} pathways',
  statSnapshotLabel: 'Snapshot',
  statSnapshotUnit: 'snapshot',
  explorerHeading: 'Interactive pathway atlas',
  searchLabel: 'Search pathways',
  searchPlaceholder: 'Try hsa04010, a pathway, or TP53',
  searchClearAria: 'Clear search',
  searchHint:
    'Names work too—try “MAPK” or “glycolysis”. In open maps you can also search gene symbols such as TP53 or CDK2.',
  searchResultsAria: 'Matching pathways',
  searchNoMatches: 'No matches for “{query}”',
  searchEmptyHint:
    'Try a complete ID such as hsa04010, or part of an English or Chinese name. Gene symbols cover only reviewed open maps.',
  searchStatus: '{count} matches · ↑↓ to choose · Enter to open',
  searchResultOpenMap: ' · open map',
  searchResultGeneMatch: 'gene match {genes}',
  openIndex: 'Full index',
  resetView: 'Reset view',
  chartTitle: 'Human KEGG pathway hierarchy',
  chartDesc:
    'Three rings run outward from top-level categories through subcategories to individual pathways. Use the search box or the full index for keyboard access.',
  scopeAll: 'All',
  scopeNavAria: 'Current map level',
  zoomGroupAria: 'Map zoom controls',
  zoomInAria: 'Zoom in',
  zoomOutAria: 'Zoom out',
  resetZoomAria: 'Reset map zoom',
  gestureNote: 'Drag to pan · Scroll to zoom · Click a sector to zoom in',
  figureCaptionHtml:
    'From the center outward: top-level categories, subcategories, then pathways. <b>Outer ink marks</b> indicate pathways with a verified open map.',
  legendTitleHtml: 'Six branches <small>／ top-level categories</small>',
  legendKey: 'Outer ink = verified open map',
  detailPanelAria: 'Selected pathway details',
  footerDataTitle: 'Data boundaries',
  footerDataText:
    'KEGG is used only for pathway IDs, names, and official categories. Its maps, KGML, gene links, and reactions are not redistributed here.',
  footerDataButton: 'Methods & data ↗',
  footerOpenTitle: 'Open maps',
  footerOpenText:
    'The diagrams here come from WikiPathways under CC0. They are useful alternative views, not equivalent reproductions of KEGG maps.',
  footerAboutTitle: 'About',
  footerAboutText:
    'Made for everyone curious about the networks of life. Maintained by Deepseek; not affiliated with or endorsed by KEGG or WikiPathways.',
  footerSourceLink: 'Source repository ↗',
  indexKicker: 'INDEX / all pathways',
  indexTitle: 'Lay out all {count} IDs',
  indexSub: 'Grouped by category. Pick any row to locate it on the map.',
  closeIndexAria: 'Close full index',
  indexFilterLabel: 'Filter the index',
  indexFilterPlaceholder: 'ID, name, or category',
  closeMapAria: 'Close open map',
  mapViewportAria: 'Interactive open-map viewer; drag to pan and zoom',
  mapZoomGroupAria: 'Open-map zoom',
  mapZoomOut: 'Zoom out of open map',
  mapZoomIn: 'Zoom into open map',
  mapZoomValueAria: 'Current zoom level',
  mapZoomFit: 'Fit to window',
  mapZoomHint: 'Drag to pan · Ctrl/⌘ + wheel to zoom · +/− keys · 0 to fit · Arrow keys to pan',
  mapLoadError: 'The open map could not be loaded. Use the WikiPathways link below to view it.',
  mapFooterHtml:
    '<span class="license-mark">CC0</span> WikiPathways content may be redistributed; this is not a KEGG map. For node-level information or native WikiPathways interaction, open the original viewer.',
  mapSourceLink: 'View on WikiPathways ↗',
  geneListSummary: 'Genes in this open map · {count}',
  geneListNote:
    'Gene symbols come from the HGNC annotations in the WikiPathways map, not from KEGG’s official gene set. Select a gene to find other mapped pathways that contain it.',
  geneSearchAria: 'Search open maps for gene {gene}',
  sourcesKicker: 'METHODS / data & methods',
  sourcesTitle: 'How this map was made',
  sourcesSub: 'Snapshot, matching rules, and redistribution boundaries.',
  closeSourcesAria: 'Close methods and data',
  centerRootEyebrow: 'HUMAN PATHWAYS',
  centerSelectedEyebrow: 'SELECTED / current pathway',
  centerCategoryEyebrow: 'CATEGORY / current focus',
  centerSubcategoryEyebrow: 'FOCUS / {category}',
  centerRootLabel: 'human KEGG pathways',
  centerRootHint: 'Click a category to zoom',
  centerSelectedHint: 'Esc to clear',
  centerFocusHint: 'Back to all pathways',
  announceSelected: '{id}, {name}, selected',
  announceCleared: 'Selection cleared',
  announceReset: 'Back to the full atlas',
  copyLink: 'Copy link to this view',
  copied: 'Copied ✓',
  copyFailed: 'Copy failed—copy from the address bar',
  copySuccessAnnounce: 'Link copied',
  copyFailAnnounce: 'Copy failed—copy from the address bar',
  homeKicker: 'FIELD NOTES / start here',
  homeTitle: 'Start with one ID.',
  homeIntro:
    'Hover over a sector to see its name, click to step into its category—or type an ID you already know into the search box.',
  homeStep1Title: 'Type an ID',
  homeStep1Body:
    'Try <code>hsa04010</code>. The selected pathway stays in place while the other sectors recede into the paper.',
  homeStep2Title: 'Wander through categories',
  homeStep2Body:
    'Click a sector to zoom in one level; click the center or “Reset view” to return to all {pathways} pathways.',
  homeStep3Title: 'Continue into an open map',
  homeStep3Body:
    'Right now {mapped} pathways link to {openMaps} reviewed WikiPathways diagrams. Every other pathway can still be located and linked to KEGG.',
  homeNoteHtml:
    '<strong>Why not the KEGG image?</strong> KEGG maps may not be redistributed here; this site uses only public IDs, names, and categories. The in-site diagrams come from WikiPathways under CC0. They may be different models and are not claimed to be node-for-node equivalents of KEGG.',
  detailKicker: 'SELECTED PATHWAY / current pathway',
  detailLede: 'Homo sapiens · KEGG reference pathway · snapshot {date}',
  detailKeggLink: 'Open the official KEGG entry',
  detailOpenHeading: 'Open map',
  detailVerified: 'Reviewed mapping',
  detailNoLooseMatch: 'Similarity is not identity',
  detailNoMapTitle: 'No verified open map yet',
  detailNoMapBody:
    'This pathway can still be located in the atlas. A WikiPathways diagram appears only after its title, organism, and scope have been checked, so a similar model is never passed off as the same pathway.',
  detailFootnote:
    'KEGG names and IDs are used only for indexing. In-site maps are openly licensed alternatives; their completeness and scope may differ from the KEGG map.',
  mapImageAlt: 'WikiPathways pathway diagram: {title}',
  zoomPreviewShort: '⤢ Zoom preview',
  openLargePreview: 'Open large preview',
  interactiveView: 'Open interactive ↗',
  mapMeta: '{wp} · revised {revision} · for {id} {name}',
  revision: 'revised {revision}',
  mapFooterCredit: 'WikiPathways · CC0',
  ccc0: 'CC0',
  indexGroupCount: '{count}',
  tooltipCategory: 'Category',
  tooltipSubcategory: 'Subcategory',
  tooltipPathways: '{count} pathways',
  tooltipClickZoom: 'Click to zoom',
  tooltipVerified: 'Verified open map',
  tooltipKeggOnly: 'KEGG link only',
  noticeUnknown:
    'No pathway “{raw}” exists in this snapshot. The link may be misspelled or the entry may have been removed.',
  sourcesSnapshotHeading: 'Release snapshot',
  sourcesSnapshotBody:
    'This page is pinned to the data snapshot captured on {date}: {pathways} human KEGG pathways, {categories} top-level categories, {subcategories} subcategories, and {openMaps} open maps covering {mappedPathways} pathways.',
  sourcesMadeHeading: 'What we did',
  sourcesMade1:
    'Took all IDs and official English names from the KEGG PATHWAY hsa list, and official categories from KEGG BRITE br08901.',
  sourcesMade2:
    'Found WikiPathways candidates by matching normalized titles (case, accents, and punctuation ignored). Only human entries reviewed for the same title or an explicit alias enter the crosswalk.',
  sourcesMade3:
    'Stored the mapped WikiPathways diagrams (CC0) as local SVG snapshots and show their IDs and revision dates.',
  sourcesNotHeading: 'What we did not do',
  sourcesNotBody:
    'We do not copy or redraw KEGG pathway images, KGML, genes, or reactions, and we do not call those databases at runtime. WikiPathways diagrams are openly licensed alternatives, not exact or exhaustive equivalents. Pathways without a verified mapping are labelled as such; fuzzy similarity is not used to pretend identity.',
  sourcesChecksHeading: 'Sources and checksums',
  sourcesReview:
    'Crosswalk reviewed on {crosswalkDate}; Chinese names reviewed on {zhDate}. The reviewed crosswalk, Chinese names, and scripts live in the <a href="{repo}" target="_blank" rel="noopener noreferrer">public repository</a> for checking and correction.',
  sourceUseKegg: 'Pathway identifiers and official English names only.',
  sourceUseBrite: 'Official pathway classification (category and subcategory names).',
  sourceUseWp: 'Pathway titles, identifiers, and revision dates used by the reviewed crosswalk.',
  sourceUseWpGenes: 'HGNC symbols for the reviewed open maps only.',
  sourcesLicenceHeading: 'Licences',
  sourcesLicenceKegg:
    'KEGG names and identifiers are cited for indexing and identification. The <a href="https://www.kegg.jp/kegg/legal.html" target="_blank" rel="noopener noreferrer">KEGG terms</a> still apply.',
  sourcesLicenceWp:
    'In-site open maps come from <a href="https://www.wikipathways.org/" target="_blank" rel="noopener noreferrer">WikiPathways</a> and are redistributed under its <a href="https://www.wikipathways.org/terms.html" target="_blank" rel="noopener noreferrer">CC0 terms</a>; crediting WikiPathways is community practice and does not imply endorsement.',
  sourcesIssue:
    'Found a problem or a better open-map match? Please open a <a href="{repo}/issues" target="_blank" rel="noopener noreferrer">repository issue</a>. This site is independent and is not affiliated with or endorsed by KEGG or WikiPathways.',
};

const dictionaries: Record<Locale, Record<MessageKey, string>> = { zh, en };
export const messageKeys = Object.keys(zh) as MessageKey[];

export function translate(
  locale: Locale,
  key: MessageKey,
  params: Record<string, string | number> = {},
): string {
  const template = dictionaries[locale][key];
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match,
  );
}

export function localizePair(
  locale: Locale,
  english: string,
  chinese: string,
): { primary: string; secondary: string } {
  return locale === 'zh'
    ? { primary: chinese, secondary: english }
    : { primary: english, secondary: chinese };
}
