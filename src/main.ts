import './style.css';
import atlasJson from './generated/atlas.json';
import { searchPathways } from './lib/search';
import { hashForPathway, parsePathwayHash } from './lib/hash-state';
import { CATEGORY_COLORS, createSunburst, type SunburstController } from './ui/sunburst';
import type { AtlasData, OpenMap, Pathway } from './lib/types';

const data = atlasJson as unknown as AtlasData;
const BASE = import.meta.env.BASE_URL;
const REPO_URL = 'https://github.com/DooYal/kegg-pathway-atlas';
const BASE_TITLE = '人类通路图谱 · Human KEGG Pathway Atlas';

function need<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing required element: ${selector}`);
  return element;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function assetUrl(path: string): string {
  return `${BASE}${path.replace(/^\/+/, '')}`;
}

function categoryColor(categoryId: string): string {
  return CATEGORY_COLORS[categoryId] ?? '#5c5c55';
}

const categoryById = new Map(data.categories.map((category) => [category.id, category]));
const subcategoryToCategory = new Map<string, string>();
const subcategoryNameById = new Map<string, string>();
for (const category of data.categories) {
  for (const subcategory of category.subcategories) {
    subcategoryToCategory.set(subcategory.id, category.id);
    subcategoryNameById.set(subcategory.id, subcategory.name);
  }
}
const pathwayById = new Map(data.pathways.map((pathway) => [pathway.id, pathway]));
const knownIds = new Set(pathwayById.keys());
const openMaps: Array<{ map: OpenMap; pathway: Pathway }> = data.pathways.flatMap((pathway) =>
  pathway.openMaps.map((map) => ({ map, pathway })),
);

const detailContent = need<HTMLElement>('#detail-content');
const legend = need<HTMLElement>('#category-legend');
const centerButton = need<HTMLButtonElement>('#chart-center');
const centerValue = need<HTMLElement>('#center-value');
const centerLabel = need<HTMLElement>('#center-label');
const centerEyebrow = need<HTMLElement>('.chart-center__eyebrow');
const centerHint = need<HTMLElement>('#center-hint');
const scopeNav = need<HTMLElement>('#scope-nav');
const searchInput = need<HTMLInputElement>('#pathway-search');
const searchShell = need<HTMLElement>('#search-shell');
const searchResultsElement = need<HTMLUListElement>('#search-results');
const searchStatus = need<HTMLElement>('#search-status');
const searchClearButton = need<HTMLButtonElement>('#search-clear');
const indexDialog = need<HTMLDialogElement>('#index-dialog');
const indexList = need<HTMLElement>('#index-list');
const indexFilter = need<HTMLInputElement>('#index-filter');
const indexCount = need<HTMLElement>('#index-count');
const mapDialog = need<HTMLDialogElement>('#map-dialog');
const mapViewport = need<HTMLElement>('#map-viewport');
const mapImage = need<HTMLImageElement>('#map-full-image');
const mapTitle = need<HTMLElement>('#map-title');
const mapMeta = need<HTMLElement>('#map-meta');
const mapSourceLink = need<HTMLAnchorElement>('#map-source-link');
const sourcesDialog = need<HTMLDialogElement>('#sources-dialog');
const sourcesContent = need<HTMLElement>('#sources-content');
const notice = need<HTMLElement>('#notice');
const announcer = need<HTMLElement>('#announcer');

let chart: SunburstController;
let selectedId: string | null = null;
let focusId: string | null = null;
let searchResults: Pathway[] = [];
let activeSearchResult = -1;
let noticeTimer: number | undefined;
let copyResetTimer: number | undefined;

function announce(message: string): void {
  announcer.textContent = '';
  window.setTimeout(() => {
    announcer.textContent = message;
  }, 20);
}

function showNotice(message: string): void {
  notice.textContent = message;
  notice.hidden = false;
  window.clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(() => {
    notice.hidden = true;
  }, 6500);
}

function hideNotice(): void {
  notice.hidden = true;
  window.clearTimeout(noticeTimer);
}

function populateHeader(): void {
  need<HTMLElement>('#stat-pathways').textContent = String(data.meta.counts.pathways);
  need<HTMLElement>('#stat-open').textContent = String(data.meta.counts.openMaps);
  need<HTMLElement>('#stat-open-note').textContent = `覆盖 ${data.meta.counts.mappedPathways} 条通路`;
  need<HTMLElement>('#stat-snapshot').textContent = data.meta.snapshotDate.replaceAll('-', '.');
  need<HTMLElement>('#index-button-count').textContent = String(data.meta.counts.pathways);
  need<HTMLElement>('#index-title').textContent = `把 ${data.meta.counts.pathways} 个 ID 摊开看`;
}

function buildLegend(): void {
  legend.innerHTML = data.categories
    .map((category) => {
      const color = categoryColor(category.id);
      return `<button class="category-button" type="button" data-category-id="${escapeHtml(
        category.id,
      )}" aria-pressed="false" style="--category-color: ${color}">
        <span class="category-button__swatch" aria-hidden="true"></span>
        <span>
          <span class="category-button__name">${escapeHtml(category.nameZh ?? category.name)}</span>
          <span class="category-button__en">${escapeHtml(category.name)}</span>
        </span>
        <span class="category-button__count">${category.count}</span>
      </button>`;
    })
    .join('');
}

function categoryForScope(): string | null {
  if (selectedId) return pathwayById.get(selectedId)?.categoryId ?? null;
  if (focusId) {
    if (categoryById.has(focusId)) return focusId;
    return subcategoryToCategory.get(focusId) ?? null;
  }
  return null;
}

function updateLegendState(): void {
  const activeCategory = categoryForScope();
  for (const button of legend.querySelectorAll<HTMLButtonElement>('[data-category-id]')) {
    button.setAttribute('aria-pressed', String(button.dataset.categoryId === activeCategory));
  }
}

function updateCenter(): void {
  centerButton.classList.toggle('is-id', Boolean(selectedId));
  if (selectedId) {
    const pathway = pathwayById.get(selectedId);
    if (!pathway) return;
    centerEyebrow.textContent = 'SELECTED / 当前通路';
    centerValue.textContent = selectedId;
    centerLabel.textContent = pathway.name;
    centerHint.textContent = 'Esc 取消选择';
    centerButton.disabled = false;
    return;
  }
  if (focusId) {
    const category = categoryById.get(focusId);
    const subcategoryName = subcategoryNameById.get(focusId);
    if (category) {
      centerEyebrow.textContent = 'CATEGORY / 当前分类';
      centerValue.textContent = String(category.count);
      centerLabel.textContent = `${category.nameZh ?? category.name} · ${category.name}`;
      centerHint.textContent = '回到完整全景';
      centerButton.disabled = false;
      return;
    }
    if (subcategoryName) {
      const owner = categoryById.get(subcategoryToCategory.get(focusId) ?? '');
      const count =
        owner?.subcategories.find((subcategory) => subcategory.id === focusId)?.count ?? 0;
      centerEyebrow.textContent = `FOCUS / ${owner?.nameZh ?? '分类'}`;
      centerValue.textContent = String(count);
      centerLabel.textContent = subcategoryName;
      centerHint.textContent = '回到完整全景';
      centerButton.disabled = false;
      return;
    }
  }
  centerEyebrow.textContent = 'HUMAN PATHWAYS';
  centerValue.textContent = String(data.meta.counts.pathways);
  centerLabel.textContent = '条人类 KEGG 通路';
  centerHint.textContent = '点击分类放大';
  centerButton.disabled = true;
}

function updateScopeNav(): void {
  const pathway = selectedId ? pathwayById.get(selectedId) : undefined;
  const activeCategoryId = categoryForScope();
  const category = activeCategoryId ? categoryById.get(activeCategoryId) : undefined;
  const subcategoryId =
    (pathway ? pathway.subcategoryId : focusId && !categoryById.has(focusId) ? focusId : null) ?? null;
  const pieces: string[] = [];
  pieces.push(
    `<button type="button" data-scope="root" title="返回完整全景">全部</button>`,
  );
  if (category) {
    pieces.push('<span class="scope-nav__sep" aria-hidden="true">/</span>');
    pieces.push(
      `<button type="button" data-scope="${escapeHtml(category.id)}" title="${escapeHtml(
        category.name,
      )}">${escapeHtml(category.nameZh ?? category.name)}</button>`,
    );
  }
  if (subcategoryId) {
    pieces.push('<span class="scope-nav__sep" aria-hidden="true">/</span>');
    pieces.push(
      `<button type="button" data-scope="${escapeHtml(subcategoryId)}" title="${escapeHtml(
        subcategoryNameById.get(subcategoryId) ?? '',
      )}">${escapeHtml(subcategoryNameById.get(subcategoryId) ?? '')}</button>`,
    );
  }
  if (pathway) {
    pieces.push('<span class="scope-nav__sep" aria-hidden="true">/</span>');
    pieces.push(
      `<span class="scope-nav__current" title="${escapeHtml(pathway.name)}">${escapeHtml(
        pathway.id,
      )}</span>`,
    );
  }
  scopeNav.innerHTML = pieces.join('');
}

function renderDetailHome(): void {
  detailContent.innerHTML = `<div class="detail-empty">
    <p class="section-kicker">FIELD NOTES / 从这里开始</p>
    <h2>从一条 ID 开始。</h2>
    <p>把鼠标放在扇区上看名字，点一下进入它的分类；也可以把已知的 ID 直接敲进搜索框。</p>
    <ol class="howto">
      <li>
        <span class="howto__num">01</span>
        <p><strong>输入一个 ID</strong>试试 <code>hsa04010</code>。选中的通路会留在原处，其余扇区退到纸面后面。</p>
      </li>
      <li>
        <span class="howto__num">02</span>
        <p><strong>沿着分类漫游</strong>点击扇区放大一层；点击中心或“重置视图”回到完整的 ${data.meta.counts.pathways} 条通路。</p>
      </li>
      <li>
        <span class="howto__num">03</span>
        <p><strong>继续看开放图谱</strong>目前有 ${data.meta.counts.mappedPathways} 条通路映射到 ${data.meta.counts.openMaps} 张经核验的 WikiPathways 图，其余仍可定位并提供 KEGG 外链。</p>
      </li>
    </ol>
    <p class="detail-note">
      <strong>为什么不是 KEGG 原图？</strong>
      KEGG 的图面不能再分发；这里只使用公开的 ID、名称与分类。站内图谱来自 WikiPathways 的 CC0 内容，可能是不同的模型，不宣称与 KEGG 逐节点等价。
    </p>
  </div>`;
}

function renderDetail(pathway: Pathway): void {
  const category = categoryById.get(pathway.categoryId);
  const subcategoryName = subcategoryNameById.get(pathway.subcategoryId) ?? '';
  const mapsMarkup = pathway.openMaps.length
    ? `<div class="open-map-list">${pathway.openMaps
        .map(
          (map) => `<article class="open-map-item">
            <button
              class="map-preview-button"
              type="button"
              data-open-map-preview="${escapeHtml(map.id)}"
            >
              <img
                src="${escapeHtml(assetUrl(map.previewPath))}"
                alt="WikiPathways 通路图：${escapeHtml(map.title)}"
                loading="lazy"
              />
              <span class="map-preview-button__zoom" aria-hidden="true">⤢ 放大预览</span>
            </button>
            <div class="open-map-caption">
              <div>
                <p class="open-map-caption__title">${escapeHtml(map.title)}</p>
                <div class="open-map-caption__meta">
                  <span class="mono">${escapeHtml(map.id)}</span>
                  <span>修订 ${escapeHtml(map.revision)}</span>
                  <span>WikiPathways · CC0</span>
                </div>
              </div>
              <div class="open-map-links">
                <button class="text-button" type="button" data-open-map-preview="${escapeHtml(map.id)}">打开大图</button>
                <a class="text-link" href="${escapeHtml(map.viewerUrl)}" target="_blank" rel="noopener noreferrer">
                  交互查看 ↗
                </a>
              </div>
            </div>
          </article>`,
        )
        .join('')}</div>`
    : `<div class="open-map-empty">
        <span class="open-map-empty__glyph" aria-hidden="true">∅</span>
        <div>
          <strong>暂无经验证的开放图谱</strong>
          <p>这条通路仍可以在总览中定位。只有标题、物种与范围核对过之后才会展示 WikiPathways 的图，以免把相似模型误当成同一条通路。</p>
        </div>
      </div>`;

  detailContent.innerHTML = `<article class="detail-pathway">
    <p class="section-kicker">SELECTED PATHWAY / 当前通路</p>
    <div class="detail-pathway__idline">
      <span class="id-badge">${escapeHtml(pathway.id)}</span>
      <span class="detail-pathway__category" style="--category-color: ${categoryColor(pathway.categoryId)}">
        <span><i aria-hidden="true"></i>${escapeHtml(category?.nameZh ?? '')}</span>
        <span aria-hidden="true">/</span>
        <span>${escapeHtml(category?.name ?? '')}</span>
        <span aria-hidden="true">/</span>
        <span>${escapeHtml(subcategoryName)}</span>
      </span>
    </div>
    <h2>${escapeHtml(pathway.name)}</h2>
    <p class="detail-pathway__lede">Homo sapiens · KEGG 参考通路 · 快照 ${escapeHtml(data.meta.snapshotDate)}</p>
    <div class="detail-actions">
      <a class="text-link" href="${escapeHtml(pathway.keggUrl)}" target="_blank" rel="noopener noreferrer">
        在 KEGG 查看官方条目 <small>↗</small>
      </a>
      <button class="text-button" type="button" data-action="copy-link">复制本页链接</button>
    </div>
    <section class="detail-block" aria-labelledby="open-map-heading">
      <div class="detail-block__head">
        <h3 id="open-map-heading">开放图谱</h3>
        <span class="verified-label"><i aria-hidden="true"></i>${pathway.openMaps.length ? '已核验映射' : '不把相似当同名'}</span>
      </div>
      ${mapsMarkup}
    </section>
    <p class="detail-footnote">
      KEGG 名称与 ID 仅作索引；站内地图是开放许可的替代视图，完整性和范围可能与 KEGG 原图不同。
    </p>
  </article>`;
}

function syncSelectionUi(): void {
  document.body.dataset.selectedPathway = selectedId ?? '';
  updateCenter();
  updateScopeNav();
  updateLegendState();
  centerButton.disabled = !selectedId && !focusId;
}

function pushLocationForSelection(id: string | null): void {
  const base = `${window.location.pathname}${window.location.search}`;
  const target = id ? `${base}${hashForPathway(id)}` : base;
  if (`${base}${window.location.hash}` !== target) {
    window.history.pushState({ pathwayId: id }, '', target);
  }
}

function selectPathway(
  id: string,
  options: { history?: boolean; focus?: boolean; announce?: boolean } = {},
): boolean {
  const pathway = pathwayById.get(id);
  if (!pathway) return false;
  hideNotice();
  selectedId = id;
  chart.setSelected(id);
  if (options.focus !== false) chart.focusTo(pathway.subcategoryId);
  if (options.history !== false) pushLocationForSelection(id);
  renderDetail(pathway);
  document.title = `${id} · ${pathway.name} — 人类通路图谱`;
  syncSelectionUi();
  document.body.dataset.selectedPathway = id;
  if (options.announce !== false) announce(`${id}，${pathway.name}，已选中`);
  return true;
}

function clearSelection(options: { history?: boolean; announce?: boolean } = {}): void {
  if (!selectedId) return;
  selectedId = null;
  chart.setSelected(null);
  if (options.history !== false) pushLocationForSelection(null);
  renderDetailHome();
  document.title = BASE_TITLE;
  syncSelectionUi();
  document.body.dataset.selectedPathway = '';
  if (options.announce !== false) announce('已取消选中');
}

function resetEverything(): void {
  selectedId = null;
  focusId = null;
  pushLocationForSelection(null);
  chart.setSelected(null);
  chart.resetView();
  renderDetailHome();
  document.title = BASE_TITLE;
  hideNotice();
  syncSelectionUi();
  document.body.dataset.selectedPathway = '';
  announce('已回到完整全景');
}

function focusScope(id: string | null): void {
  if (!id) {
    if (selectedId) clearSelection({ announce: false });
    chart.focusTo('root');
    return;
  }
  if (selectedId) clearSelection({ announce: false });
  chart.focusTo(id);
}

function closeSearchResults(): void {
  searchResultsElement.hidden = true;
  searchInput.setAttribute('aria-expanded', 'false');
  searchInput.removeAttribute('aria-activedescendant');
  activeSearchResult = -1;
}

function updateActiveSearchResult(): void {
  const items = [...searchResultsElement.querySelectorAll<HTMLElement>('.search-result')];
  items.forEach((item, index) => {
    const active = index === activeSearchResult;
    item.setAttribute('aria-selected', String(active));
    if (active) {
      searchInput.setAttribute('aria-activedescendant', item.id);
      item.scrollIntoView({ block: 'nearest' });
    }
  });
  if (activeSearchResult < 0) searchInput.removeAttribute('aria-activedescendant');
}

function renderSearchResults(results: Pathway[], query: string): void {
  searchResults = results;
  searchClearButton.hidden = !searchInput.value;
  if (!query.trim()) {
    searchStatus.textContent = '';
    closeSearchResults();
    return;
  }
  activeSearchResult = results.length ? 0 : -1;
  if (!results.length) {
    searchResultsElement.innerHTML = `<li class="search-empty" role="presentation">没有匹配的 pathway。试试完整 ID，如 hsa04010，或英文名称片段。</li>`;
    searchStatus.textContent = `没有匹配“${query.trim()}”`;
  } else {
    searchResultsElement.innerHTML = results
      .map((pathway) => {
        const category = categoryById.get(pathway.categoryId);
        return `<li
          class="search-result"
          id="search-option-${escapeHtml(pathway.id)}"
          role="option"
          aria-selected="false"
          data-result-id="${escapeHtml(pathway.id)}"
          style="--category-color: ${categoryColor(pathway.categoryId)}"
        >
          <span class="search-result__swatch" aria-hidden="true"></span>
          <span class="search-result__id">${escapeHtml(pathway.id)}</span>
          <span class="search-result__name">${escapeHtml(pathway.name)}</span>
          <span class="search-result__meta">${escapeHtml(category?.nameZh ?? '')}${
            pathway.openMaps.length ? ' · 开放图谱' : ''
          }</span>
        </li>`;
      })
      .join('');
    searchStatus.textContent = `${results.length} 条匹配 · ↑↓ 选择 · Enter 打开`;
  }
  searchResultsElement.hidden = false;
  searchInput.setAttribute('aria-expanded', 'true');
  updateActiveSearchResult();
}

function chooseSearchResult(pathway: Pathway): void {
  searchInput.value = pathway.id;
  searchClearButton.hidden = false;
  searchResults = [];
  searchStatus.textContent = '';
  closeSearchResults();
  selectPathway(pathway.id, { focus: true });
}

function setupSearch(): void {
  searchInput.addEventListener('input', () => {
    const query = searchInput.value;
    searchResults = searchPathways(data, query);
    renderSearchResults(searchResults, query);
  });
  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      if (!searchInput.value.trim()) return;
      if (searchResultsElement.hidden) {
        renderSearchResults(searchPathways(data, searchInput.value), searchInput.value);
        return;
      }
      event.preventDefault();
      if (!searchResults.length) return;
      activeSearchResult = (activeSearchResult + 1) % searchResults.length;
      updateActiveSearchResult();
    } else if (event.key === 'ArrowUp') {
      if (searchResultsElement.hidden || !searchResults.length) return;
      event.preventDefault();
      activeSearchResult =
        (activeSearchResult - 1 + searchResults.length) % searchResults.length;
      updateActiveSearchResult();
    } else if (event.key === 'Enter') {
      if (!searchResultsElement.hidden && activeSearchResult >= 0 && searchResults[activeSearchResult]) {
        event.preventDefault();
        chooseSearchResult(searchResults[activeSearchResult]);
      }
    } else if (event.key === 'Escape') {
      if (!searchResultsElement.hidden) {
        event.preventDefault();
        closeSearchResults();
        return;
      }
      if (searchInput.value) {
        event.preventDefault();
        searchInput.value = '';
        searchClearButton.hidden = true;
        searchResults = [];
        searchStatus.textContent = '';
      } else if (selectedId) {
        event.preventDefault();
        clearSelection();
      }
    }
  });

  searchResultsElement.addEventListener('click', (event) => {
    const item = (event.target as HTMLElement).closest<HTMLElement>('[data-result-id]');
    if (!item) return;
    const pathway = pathwayById.get(item.dataset.resultId ?? '');
    if (pathway) chooseSearchResult(pathway);
  });

  searchClearButton.addEventListener('click', () => {
    searchInput.value = '';
    searchClearButton.hidden = true;
    searchResults = [];
    searchStatus.textContent = '';
    closeSearchResults();
    searchInput.focus();
  });

  document.addEventListener('pointerdown', (event) => {
    if (!searchShell.contains(event.target as Node)) closeSearchResults();
  });

  document.addEventListener('keydown', (event) => {
    const target = event.target as HTMLElement | null;
    const typing =
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target?.isContentEditable === true;
    if (
      event.key === '/' &&
      !typing &&
      !document.querySelector('dialog[open]') &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      event.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
    if (
      event.key === 'Escape' &&
      !document.querySelector('dialog[open]') &&
      target !== searchInput &&
      selectedId
    ) {
      clearSelection();
    }
  });
}

function buildIndex(): void {
  const query = indexFilter.value.trim();
  const matching = query ? searchPathways(data, query) : data.pathways;
  const allowed = new Set(matching.map((pathway) => pathway.id));
  const blocks: string[] = [];
  for (const category of data.categories) {
    const pathways = data.pathways.filter(
      (pathway) => pathway.categoryId === category.id && allowed.has(pathway.id),
    );
    if (!pathways.length) continue;
    blocks.push(`<section class="index-group" aria-labelledby="index-${escapeHtml(category.id)}">
      <h3 class="index-group__heading" id="index-${escapeHtml(category.id)}" style="--category-color: ${categoryColor(category.id)}">
        <i aria-hidden="true"></i>
        <span>${escapeHtml(category.nameZh ?? category.name)}</span>
        <small>${escapeHtml(category.name)}</small>
        <span>${pathways.length}</span>
      </h3>
      <div class="index-items">
        ${pathways
          .map(
            (pathway) => `<button class="index-item${pathway.openMaps.length ? ' has-open' : ''}" type="button" data-index-pathway="${escapeHtml(pathway.id)}">
              <span class="index-item__id">${escapeHtml(pathway.id)}</span>
              <span class="index-item__name">${escapeHtml(pathway.name)}</span>
              <span class="index-item__dot" aria-hidden="true"></span>
            </button>`,
          )
          .join('')}
      </div>
    </section>`);
  }
  indexList.innerHTML = blocks.length
    ? blocks.join('')
    : `<p class="index-empty">没有匹配“${escapeHtml(query)}”的通路。再试一个更短的名称片段，或完整的 hsa ID。</p>`;
  indexCount.textContent = `${matching.length} / ${data.meta.counts.pathways}`;
}

function setupIndex(): void {
  need<HTMLButtonElement>('#open-index').addEventListener('click', () => {
    indexFilter.value = '';
    buildIndex();
    indexDialog.showModal();
    window.requestAnimationFrame(() => indexFilter.focus());
  });
  indexFilter.addEventListener('input', buildIndex);
  indexList.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-index-pathway]');
    if (!button?.dataset.indexPathway) return;
    indexDialog.close();
    selectPathway(button.dataset.indexPathway, { focus: true });
  });
}

function showMapDialog(map: OpenMap): void {
  const source = openMaps.find((entry) => entry.map.id === map.id);
  mapTitle.textContent = map.title;
  mapMeta.textContent = `${map.id} · 修订 ${map.revision}${
    source ? ` · 对应 ${source.pathway.id} ${source.pathway.name}` : ''
  }`;
  mapImage.src = assetUrl(map.previewPath);
  mapImage.alt = `WikiPathways ${map.title}（${map.id}）通路预览图`;
  mapSourceLink.href = map.viewerUrl;
  mapViewport.classList.remove('is-actual');
  need<HTMLButtonElement>('#toggle-map-size').textContent = '切换实际大小';
  if (!mapDialog.open) mapDialog.showModal();
}

function setupDetailActions(): void {
  detailContent.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const preview = target.closest<HTMLElement>('[data-open-map-preview]');
    if (preview?.dataset.openMapPreview) {
      const match = openMaps.find((entry) => entry.map.id === preview.dataset.openMapPreview);
      if (match) showMapDialog(match.map);
      return;
    }
    const copy = target.closest<HTMLButtonElement>('[data-action="copy-link"]');
    if (copy) {
      const finish = (ok: boolean) => {
        copy.textContent = ok ? '已复制 ✓' : '复制失败，请复制地址栏';
        announce(ok ? '链接已复制' : '复制失败，请从地址栏复制');
        window.clearTimeout(copyResetTimer);
        copyResetTimer = window.setTimeout(() => {
          if (copy.isConnected) copy.textContent = '复制本页链接';
        }, 2400);
      };
      navigator.clipboard
        ?.writeText(window.location.href)
        .then(() => finish(true))
        .catch(() => finish(false)) ?? finish(false);
    }
  });

  need<HTMLButtonElement>('#toggle-map-size').addEventListener('click', (event) => {
    const button = event.currentTarget as HTMLButtonElement;
    const actual = mapViewport.classList.toggle('is-actual');
    button.textContent = actual ? '适应窗口大小' : '切换实际大小';
    if (actual) {
      mapViewport.scrollTo({ top: 0, left: 0 });
    }
  });
}

function showSources(): void {
  const sourcesMarkup = data.meta.sources
    .map(
      (source) => `<li>
        <a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.name)} ↗</a>
        <span> · ${escapeHtml(source.use)}</span>
        <small>${escapeHtml(source.url)}<br />SHA-256 ${escapeHtml(source.sha256)}</small>
      </li>`,
    )
    .join('');
  sourcesContent.innerHTML = `<h3>发布快照</h3>
    <p>本页固定使用 ${escapeHtml(data.meta.snapshotDate)} 抓取的数据快照：${data.meta.counts.pathways} 条人类 KEGG pathway、${data.meta.counts.categories} 个一级分类、${data.meta.counts.subcategories} 个二级分类、${data.meta.counts.openMaps} 张开放图谱，覆盖 ${data.meta.counts.mappedPathways} 条通路。</p>
    <h3>做了什么</h3>
    <ul>
      <li>从 KEGG PATHWAY 的 hsa 清单取全部 ID 与官方英文名；从 KEGG BRITE br08901 取官方分类。</li>
      <li>用去重音、忽略大小写和标点后的同名标题找出 WikiPathways 候选；只有经过人工浏览核对的同名或明确别名才会进入映射。</li>
      <li>把映射到的 WikiPathways 图（CC0）作为本地 SVG 快照存入站点，并显示其 ID 与修订日期。</li>
    </ul>
    <h3>没有做什么</h3>
    <p>不复制或重绘 KEGG 通路原图、KGML、基因或反应条目，也不在浏览器里实时查询这些数据库。WikiPathways 图是开放许可的替代视图，不是 KEGG 原图的等价复刻；没有已验证映射的通路会明确标出，不能用模糊相似度冒充同一条通路。</p>
    <h3>来源与校验和</h3>
    <ul class="source-list">${sourcesMarkup}</ul>
    <p>映射审阅日期：${escapeHtml(data.meta.crosswalkReviewedAt ?? '尚未审阅')}。人工映射文件与脚本都放在<a href="${REPO_URL}/blob/main/data/open-pathway-crosswalk.json" target="_blank" rel="noopener noreferrer">公开仓库</a>，可供复核和纠错。</p>
    <h3>许可证</h3>
    <p>KEGG 的名称与 ID 在索引与识别用途下引用，KEGG 的<a href="https://www.kegg.jp/kegg/legal.html" target="_blank" rel="noopener noreferrer">使用条款</a>仍适用于 KEGG。站内开放图谱来自 <a href="https://www.wikipathways.org/" target="_blank" rel="noopener noreferrer">WikiPathways</a>，按其<a href="https://www.wikipathways.org/terms.html" target="_blank" rel="noopener noreferrer">条款</a>以 CC0 再分发；引用 WikiPathways 是社区规范，不表示其背书。</p>
    <p>发现问题或有更准确的开放图谱对应，欢迎在<a href="${REPO_URL}/issues" target="_blank" rel="noopener noreferrer">仓库 issue</a> 提出。这个站点与 KEGG 或 WikiPathways 都没有隶属或背书关系。</p>`;
  sourcesDialog.showModal();
}

function setupDialogs(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-close-dialog]').forEach((button) => {
    button.addEventListener('click', () => button.closest('dialog')?.close());
  });
  document.querySelectorAll<HTMLDialogElement>('dialog.sheet').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  });
  mapDialog.addEventListener('close', () => {
    mapViewport.classList.remove('is-actual');
    mapImage.removeAttribute('src');
  });
  need<HTMLButtonElement>('#open-sources').addEventListener('click', showSources);
}

function setupControls(): void {
  need<HTMLButtonElement>('#reset-view').addEventListener('click', resetEverything);
  need<HTMLButtonElement>('#zoom-in').addEventListener('click', () => chart.zoomIn());
  need<HTMLButtonElement>('#zoom-out').addEventListener('click', () => chart.zoomOut());
  need<HTMLButtonElement>('#reset-zoom').addEventListener('click', () => chart.resetZoom());
  centerButton.addEventListener('click', () => {
    if (selectedId) {
      clearSelection();
    } else if (focusId) {
      chart.focusTo('root');
    }
  });
  legend.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-category-id]');
    if (button?.dataset.categoryId) focusScope(button.dataset.categoryId);
  });
  scopeNav.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-scope]');
    if (!button?.dataset.scope) return;
    focusScope(button.dataset.scope === 'root' ? null : button.dataset.scope);
  });
}

function applyLocationState(): void {
  const state = parsePathwayHash(window.location.hash, knownIds);
  if (state.valid) {
    hideNotice();
    if (state.id) {
      if (selectedId !== state.id) {
        selectPathway(state.id, { history: false, focus: true, announce: false });
      }
    } else if (selectedId) {
      clearSelection({ history: false, announce: false });
    }
    if (!state.id) chart.focusTo('root');
    return;
  }
  if (selectedId) clearSelection({ history: false, announce: false });
  chart.focusTo('root');
  showNotice(`没有找到通路“${state.raw}”。它可能已从本次快照中移除，或链接拼写有误。`);
}

function setupRouting(): void {
  window.addEventListener('popstate', applyLocationState);
  window.addEventListener('hashchange', applyLocationState);
  applyLocationState();
}

function setupChart(): void {
  const stage = need<HTMLElement>('#chart-stage');
  chart = createSunburst(stage, data, {
    onFocusChange(id) {
      focusId = id;
      syncSelectionUi();
    },
    onPathwaySelected(id) {
      selectPathway(id, { focus: true });
    },
    onSelectionCleared() {
      clearSelection();
    },
  });
}

function start(): void {
  populateHeader();
  buildLegend();
  renderDetailHome();
  setupChart();
  setupSearch();
  setupIndex();
  setupDetailActions();
  setupDialogs();
  setupControls();
  setupRouting();
  syncSelectionUi();
}

start();
