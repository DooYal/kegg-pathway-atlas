import './style.css';
import atlasJson from './generated/atlas.json';
import { matchingGeneSymbols, searchPathways } from './lib/search';
import { hashForPathway, parsePathwayHash } from './lib/hash-state';
import { CATEGORY_COLORS, createSunburst, type SunburstController } from './ui/sunburst';
import { createMapViewer, type MapViewerController } from './ui/map-viewer';
import {
  isLocale,
  localizePair,
  translate,
  type Locale,
  type MessageKey,
} from './i18n';
import type { AtlasData, Category, OpenMap, Pathway, Subcategory } from './lib/types';

const data = atlasJson as unknown as AtlasData;
const BASE = import.meta.env.BASE_URL;
const REPO_URL = 'https://github.com/DooYal/kegg-pathway-atlas';
const LOCALE_KEY = 'kegg-pathway-atlas.locale';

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
const subcategoryById = new Map<string, Subcategory>();
const subcategoryToCategory = new Map<string, string>();
for (const category of data.categories) {
  for (const subcategory of category.subcategories) {
    subcategoryToCategory.set(subcategory.id, category.id);
    subcategoryById.set(subcategory.id, subcategory);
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
const centerEyebrow = need<HTMLElement>('#center-eyebrow');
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
const mapError = need<HTMLElement>('#map-error');
const mapZoomIn = need<HTMLButtonElement>('#map-zoom-in');
const mapZoomOut = need<HTMLButtonElement>('#map-zoom-out');
const mapZoomReset = need<HTMLButtonElement>('#map-zoom-reset');
const mapZoomValue = need<HTMLOutputElement>('#map-zoom-value');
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
let activeMap: OpenMap | null = null;
let mapViewer: MapViewerController;

function storedLocale(): string | null {
  try {
    return window.localStorage.getItem(LOCALE_KEY);
  } catch {
    return null;
  }
}

function detectLocale(): Locale {
  const fromUrl = new URLSearchParams(window.location.search).get('lang');
  if (isLocale(fromUrl)) return fromUrl;
  const stored = storedLocale();
  if (isLocale(stored)) return stored;
  const browserLocales =
    navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
  return browserLocales.some((value) => value.toLowerCase().startsWith('zh')) ? 'zh' : 'en';
}

let locale: Locale = detectLocale();

function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  return translate(locale, key, params);
}

function alternateLang(): string {
  return locale === 'zh' ? 'en' : 'zh-CN';
}

function pathwayNames(pathway: Pathway): { primary: string; secondary: string } {
  return localizePair(locale, pathway.name, pathway.nameZh);
}

function categoryNames(category: Category): { primary: string; secondary: string } {
  return localizePair(locale, category.name, category.nameZh);
}

function subcategoryNames(subcategoryId: string): { primary: string; secondary: string } {
  const subcategory = subcategoryById.get(subcategoryId);
  if (!subcategory) return { primary: subcategoryId, secondary: '' };
  return localizePair(locale, subcategory.name, subcategory.nameZh);
}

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

function syncDocumentTitle(): void {
  const pathway = selectedId ? pathwayById.get(selectedId) : undefined;
  document.title = pathway
    ? t('docTitleSelected', { id: pathway.id, name: pathwayNames(pathway).primary })
    : t('docTitleHome');
}

function applyStaticTranslations(): void {
  document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((element) => {
    element.textContent = t(element.dataset.i18n as MessageKey);
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-html]').forEach((element) => {
    element.innerHTML = t(element.dataset.i18nHtml as MessageKey);
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-aria-label]').forEach((element) => {
    element.setAttribute('aria-label', t(element.dataset.i18nAriaLabel as MessageKey));
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-placeholder]').forEach((element) => {
    element.setAttribute('placeholder', t(element.dataset.i18nPlaceholder as MessageKey));
  });
  const description = document.querySelector<HTMLMetaElement>('#page-description');
  if (description) description.setAttribute('content', t('metaDescription'));
  document.querySelectorAll<HTMLButtonElement>('[data-locale]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.locale === locale));
  });
}

function populateHeader(): void {
  need<HTMLElement>('#stat-pathways').textContent = String(data.meta.counts.pathways);
  need<HTMLElement>('#stat-open').textContent = String(data.meta.counts.openMaps);
  need<HTMLElement>('#stat-open-note').textContent = t('statOpenNote', {
    mapped: data.meta.counts.mappedPathways,
  });
  need<HTMLElement>('#stat-snapshot').textContent = data.meta.snapshotDate.replaceAll('-', '.');
  need<HTMLElement>('#index-button-count').textContent = String(data.meta.counts.pathways);
  need<HTMLElement>('#index-title').textContent = t('indexTitle', {
    count: data.meta.counts.pathways,
  });
}

function buildLegend(): void {
  legend.innerHTML = data.categories
    .map((category) => {
      const color = categoryColor(category.id);
      const names = categoryNames(category);
      return `<button class="category-button" type="button" data-category-id="${escapeHtml(
        category.id,
      )}" aria-pressed="false" style="--category-color: ${color}">
        <span class="category-button__swatch" aria-hidden="true"></span>
        <span>
          <span class="category-button__name">${escapeHtml(names.primary)}</span>
          <span class="category-button__en" lang="${alternateLang()}">${escapeHtml(names.secondary)}</span>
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
    centerEyebrow.textContent = t('centerSelectedEyebrow');
    centerValue.textContent = selectedId;
    centerLabel.textContent = pathwayNames(pathway).primary;
    centerHint.textContent = t('centerSelectedHint');
    centerButton.disabled = false;
    return;
  }
  if (focusId) {
    const category = categoryById.get(focusId);
    const subcategory = subcategoryById.get(focusId);
    if (category) {
      centerEyebrow.textContent = t('centerCategoryEyebrow');
      centerValue.textContent = String(category.count);
      centerLabel.textContent = categoryNames(category).primary;
      centerHint.textContent = t('centerFocusHint');
      centerButton.disabled = false;
      return;
    }
    if (subcategory) {
      const owner = categoryById.get(subcategoryToCategory.get(focusId) ?? '');
      centerEyebrow.textContent = t('centerSubcategoryEyebrow', {
        category: owner ? categoryNames(owner).primary : '',
      });
      centerValue.textContent = String(subcategory.count);
      centerLabel.textContent = subcategoryNames(focusId).primary;
      centerHint.textContent = t('centerFocusHint');
      centerButton.disabled = false;
      return;
    }
  }
  centerEyebrow.textContent = t('centerRootEyebrow');
  centerValue.textContent = String(data.meta.counts.pathways);
  centerLabel.textContent = t('centerRootLabel');
  centerHint.textContent = t('centerRootHint');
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
    `<button type="button" data-scope="root" title="${escapeHtml(t('centerFocusHint'))}">${escapeHtml(
      t('scopeAll'),
    )}</button>`,
  );
  if (category) {
    const names = categoryNames(category);
    pieces.push('<span class="scope-nav__sep" aria-hidden="true">/</span>');
    pieces.push(
      `<button type="button" data-scope="${escapeHtml(category.id)}" title="${escapeHtml(
        `${names.primary} · ${names.secondary}`,
      )}">${escapeHtml(names.primary)}</button>`,
    );
  }
  if (subcategoryId) {
    const names = subcategoryNames(subcategoryId);
    pieces.push('<span class="scope-nav__sep" aria-hidden="true">/</span>');
    pieces.push(
      `<button type="button" data-scope="${escapeHtml(subcategoryId)}" title="${escapeHtml(
        `${names.primary} · ${names.secondary}`,
      )}">${escapeHtml(names.primary)}</button>`,
    );
  }
  if (pathway) {
    const names = pathwayNames(pathway);
    pieces.push('<span class="scope-nav__sep" aria-hidden="true">/</span>');
    pieces.push(
      `<span class="scope-nav__current" title="${escapeHtml(
        `${names.primary} · ${names.secondary}`,
      )}">${escapeHtml(pathway.id)}</span>`,
    );
  }
  scopeNav.innerHTML = pieces.join('');
}

function renderDetailHome(): void {
  detailContent.innerHTML = `<div class="detail-empty">
    <p class="section-kicker">${escapeHtml(t('homeKicker'))}</p>
    <h2>${escapeHtml(t('homeTitle'))}</h2>
    <p>${escapeHtml(t('homeIntro'))}</p>
    <ol class="howto">
      <li>
        <span class="howto__num">01</span>
        <p><strong>${escapeHtml(t('homeStep1Title'))}</strong>${t('homeStep1Body')}</p>
      </li>
      <li>
        <span class="howto__num">02</span>
        <p><strong>${escapeHtml(t('homeStep2Title'))}</strong>${escapeHtml(
          t('homeStep2Body', { pathways: data.meta.counts.pathways }),
        )}</p>
      </li>
      <li>
        <span class="howto__num">03</span>
        <p><strong>${escapeHtml(t('homeStep3Title'))}</strong>${escapeHtml(
          t('homeStep3Body', {
            mapped: data.meta.counts.mappedPathways,
            openMaps: data.meta.counts.openMaps,
          }),
        )}</p>
      </li>
    </ol>
    <p class="detail-note">${t('homeNoteHtml')}</p>
  </div>`;
}

function renderDetail(pathway: Pathway): void {
  const category = categoryById.get(pathway.categoryId);
  const names = pathwayNames(pathway);
  const categoryName = category ? categoryNames(category).primary : '';
  const subcategoryName = subcategoryNames(pathway.subcategoryId).primary;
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
                alt="${escapeHtml(t('mapImageAlt', { title: map.title }))}"
                loading="lazy"
              />
              <span class="map-preview-button__zoom" aria-hidden="true">${escapeHtml(
                t('zoomPreviewShort'),
              )}</span>
            </button>
            <div class="open-map-caption">
              <div>
                <p class="open-map-caption__title">${escapeHtml(map.title)}</p>
                <div class="open-map-caption__meta">
                  <span class="mono">${escapeHtml(map.id)}</span>
                  <span>${escapeHtml(t('revision', { revision: map.revision }))}</span>
                  <span>${escapeHtml(t('mapFooterCredit'))}</span>
                </div>
              </div>
              <div class="open-map-links">
                <button class="text-button" type="button" data-open-map-preview="${escapeHtml(
                  map.id,
                )}">${escapeHtml(t('openLargePreview'))}</button>
                <a class="text-link" href="${escapeHtml(
                  map.viewerUrl,
                )}" target="_blank" rel="noopener noreferrer">
                  ${escapeHtml(t('interactiveView'))}
                </a>
              </div>
            </div>
            ${
              map.geneSymbols.length
                ? `<details class="gene-index">
                    <summary>${escapeHtml(t('geneListSummary', { count: map.geneSymbols.length }))}</summary>
                    <p class="gene-index__note">${escapeHtml(t('geneListNote'))}</p>
                    <div class="gene-chips">
                      ${map.geneSymbols
                        .map(
                          (gene) => `<button
                            class="gene-chip"
                            type="button"
                            data-gene-query="${escapeHtml(gene)}"
                            aria-label="${escapeHtml(t('geneSearchAria', { gene }))}"
                          >${escapeHtml(gene)}</button>`,
                        )
                        .join('')}
                    </div>
                  </details>`
                : ''
            }
          </article>`,
        )
        .join('')}</div>`
    : `<div class="open-map-empty">
        <span class="open-map-empty__glyph" aria-hidden="true">∅</span>
        <div>
          <strong>${escapeHtml(t('detailNoMapTitle'))}</strong>
          <p>${escapeHtml(t('detailNoMapBody'))}</p>
        </div>
      </div>`;

  detailContent.innerHTML = `<article class="detail-pathway">
    <p class="section-kicker">${escapeHtml(t('detailKicker'))}</p>
    <div class="detail-pathway__idline">
      <span class="id-badge">${escapeHtml(pathway.id)}</span>
      <span class="detail-pathway__category" style="--category-color: ${categoryColor(
        pathway.categoryId,
      )}">
        <span><i aria-hidden="true"></i>${escapeHtml(categoryName)}</span>
        <span aria-hidden="true">/</span>
        <span>${escapeHtml(subcategoryName)}</span>
      </span>
    </div>
    <h2>${escapeHtml(names.primary)}</h2>
    <p class="detail-pathway__alt" lang="${alternateLang()}">${escapeHtml(names.secondary)}</p>
    <p class="detail-pathway__lede">${escapeHtml(
      t('detailLede', { date: data.meta.snapshotDate }),
    )}</p>
    <div class="detail-actions">
      <a class="text-link" href="${escapeHtml(
        pathway.keggUrl,
      )}" target="_blank" rel="noopener noreferrer">
        ${escapeHtml(t('detailKeggLink'))} <small>↗</small>
      </a>
      <button class="text-button" type="button" data-action="copy-link">${escapeHtml(
        t('copyLink'),
      )}</button>
    </div>
    <section class="detail-block" aria-labelledby="open-map-heading">
      <div class="detail-block__head">
        <h3 id="open-map-heading">${escapeHtml(t('detailOpenHeading'))}</h3>
        <span class="verified-label"><i aria-hidden="true"></i>${escapeHtml(
          t(pathway.openMaps.length ? 'detailVerified' : 'detailNoLooseMatch'),
        )}</span>
      </div>
      ${mapsMarkup}
    </section>
    <p class="detail-footnote">${escapeHtml(t('detailFootnote'))}</p>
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
  syncSelectionUi();
  syncDocumentTitle();
  if (options.announce !== false) {
    announce(t('announceSelected', { id, name: pathwayNames(pathway).primary }));
  }
  return true;
}

function clearSelection(options: { history?: boolean; announce?: boolean } = {}): void {
  if (!selectedId) return;
  selectedId = null;
  chart.setSelected(null);
  if (options.history !== false) pushLocationForSelection(null);
  renderDetailHome();
  syncSelectionUi();
  syncDocumentTitle();
  if (options.announce !== false) announce(t('announceCleared'));
}

function resetEverything(): void {
  selectedId = null;
  focusId = null;
  pushLocationForSelection(null);
  chart.setSelected(null);
  chart.resetView();
  renderDetailHome();
  syncSelectionUi();
  syncDocumentTitle();
  hideNotice();
  announce(t('announceReset'));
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
    searchResultsElement.innerHTML = `<li class="search-empty" role="presentation">${escapeHtml(
      t('searchNoMatches', { query: query.trim() }),
    )} ${escapeHtml(t('searchEmptyHint'))}</li>`;
    searchStatus.textContent = t('searchNoMatches', { query: query.trim() });
  } else {
    searchResultsElement.innerHTML = results
      .map((pathway) => {
        const category = categoryById.get(pathway.categoryId);
        const names = pathwayNames(pathway);
        const matchedGenes = matchingGeneSymbols(pathway, query);
        const geneLabel = matchedGenes.length
          ? t('searchResultGeneMatch', {
              genes: `${matchedGenes.slice(0, 3).join(', ')}${
                matchedGenes.length > 3 ? ` +${matchedGenes.length - 3}` : ''
              }`,
            })
          : '';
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
          <span class="search-result__names">
            <span class="search-result__name">${escapeHtml(names.primary)}</span>
            <span class="search-result__alt" lang="${alternateLang()}">${escapeHtml(
              names.secondary,
            )}</span>
            ${geneLabel ? `<span class="search-result__gene">${escapeHtml(geneLabel)}</span>` : ''}
          </span>
          <span class="search-result__meta">${escapeHtml(
            category ? categoryNames(category).primary : '',
          )}${pathway.openMaps.length ? escapeHtml(t('searchResultOpenMap')) : ''}</span>
        </li>`;
      })
      .join('');
    searchStatus.textContent = t('searchStatus', { count: results.length });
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
    const categoryLabel = categoryNames(category);
    blocks.push(`<section class="index-group" aria-labelledby="index-${escapeHtml(category.id)}">
      <h3 class="index-group__heading" id="index-${escapeHtml(category.id)}" style="--category-color: ${categoryColor(category.id)}">
        <i aria-hidden="true"></i>
        <span>${escapeHtml(categoryLabel.primary)}</span>
        <small lang="${alternateLang()}">${escapeHtml(categoryLabel.secondary)}</small>
        <span>${pathways.length}</span>
      </h3>
      <div class="index-items">
        ${pathways
          .map((pathway) => {
            const names = pathwayNames(pathway);
            return `<button class="index-item${pathway.openMaps.length ? ' has-open' : ''}" type="button" data-index-pathway="${escapeHtml(pathway.id)}" title="${escapeHtml(
              `${names.primary} · ${names.secondary}`,
            )}">
              <span class="index-item__id">${escapeHtml(pathway.id)}</span>
              <span class="index-item__name">${escapeHtml(names.primary)}</span>
              <span class="index-item__dot" aria-hidden="true"></span>
            </button>`;
          })
          .join('')}
      </div>
    </section>`);
  }
  indexList.innerHTML = blocks.length
    ? blocks.join('')
    : `<p class="index-empty">${escapeHtml(t('searchNoMatches', { query }))} ${escapeHtml(
        t('searchEmptyHint'),
      )}</p>`;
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

function refreshMapDialogCopy(): void {
  if (!activeMap) return;
  const source = openMaps.find((entry) => entry.map.id === activeMap!.id);
  mapTitle.textContent = activeMap.title;
  mapMeta.textContent = t('mapMeta', {
    wp: activeMap.id,
    revision: activeMap.revision,
    id: source?.pathway.id ?? '',
    name: source ? pathwayNames(source.pathway).primary : '',
  });
  mapImage.alt = t('mapImageAlt', { title: activeMap.title });
}

function showMapDialog(map: OpenMap): void {
  activeMap = map;
  mapSourceLink.href = map.viewerUrl;
  refreshMapDialogCopy();
  if (!mapDialog.open) mapDialog.showModal();
  mapViewer.setImage(assetUrl(map.previewPath), t('mapImageAlt', { title: map.title }));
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
    const gene = target.closest<HTMLElement>('[data-gene-query]');
    if (gene?.dataset.geneQuery) {
      searchInput.value = gene.dataset.geneQuery;
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
      searchInput.focus({ preventScroll: true });
      searchInput.scrollIntoView({ block: 'center' });
      return;
    }
    const copy = target.closest<HTMLButtonElement>('[data-action="copy-link"]');
    if (copy) {
      const finish = (ok: boolean) => {
        copy.textContent = t(ok ? 'copied' : 'copyFailed');
        announce(t(ok ? 'copySuccessAnnounce' : 'copyFailAnnounce'));
        window.clearTimeout(copyResetTimer);
        copyResetTimer = window.setTimeout(() => {
          if (copy.isConnected) copy.textContent = t('copyLink');
        }, 2400);
      };
      const clipboard = navigator.clipboard;
      if (clipboard?.writeText) {
        clipboard.writeText(window.location.href).then(() => finish(true)).catch(() => finish(false));
      } else {
        finish(false);
      }
    }
  });
}

function sourceUseText(sourceUrl: string): string {
  if (sourceUrl.includes('list/pathway/hsa')) return t('sourceUseKegg');
  if (sourceUrl.includes('br:br08901')) return t('sourceUseBrite');
  if (sourceUrl.includes('findPathwaysByXref')) return t('sourceUseWpGenes');
  if (sourceUrl.includes('wikipathways')) return t('sourceUseWp');
  return '';
}

function renderSourcesContent(): void {
  const sourcesMarkup = data.meta.sources
    .map((source) => {
      const use = sourceUseText(source.url);
      return `<li>
        <a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.name)} ↗</a>
        <span> · ${escapeHtml(use || source.use)}</span>
        <small>${escapeHtml(source.url)}<br />SHA-256 ${escapeHtml(source.sha256)}</small>
      </li>`;
    })
    .join('');
  const counts = data.meta.counts;
  sourcesContent.innerHTML = `<h3>${escapeHtml(t('sourcesSnapshotHeading'))}</h3>
    <p>${escapeHtml(
      t('sourcesSnapshotBody', {
        date: data.meta.snapshotDate,
        pathways: counts.pathways,
        categories: counts.categories,
        subcategories: counts.subcategories,
        openMaps: counts.openMaps,
        mappedPathways: counts.mappedPathways,
      }),
    )}</p>
    <h3>${escapeHtml(t('sourcesMadeHeading'))}</h3>
    <ul>
      <li>${escapeHtml(t('sourcesMade1'))}</li>
      <li>${escapeHtml(t('sourcesMade2'))}</li>
      <li>${escapeHtml(t('sourcesMade3'))}</li>
    </ul>
    <h3>${escapeHtml(t('sourcesNotHeading'))}</h3>
    <p>${escapeHtml(t('sourcesNotBody'))}</p>
    <h3>${escapeHtml(t('sourcesChecksHeading'))}</h3>
    <ul class="source-list">${sourcesMarkup}</ul>
    <p>${t('sourcesReview', {
      repo: REPO_URL,
      crosswalkDate: escapeHtml(data.meta.crosswalkReviewedAt ?? '—'),
      zhDate: escapeHtml(data.meta.zhNamesReviewedAt ?? '—'),
    })}</p>
    <h3>${escapeHtml(t('sourcesLicenceHeading'))}</h3>
    <p>${t('sourcesLicenceKegg')}</p>
    <p>${t('sourcesLicenceWp')}</p>
    <p>${t('sourcesIssue', { repo: REPO_URL })}</p>`;
}

function showSources(): void {
  renderSourcesContent();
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
    mapViewer.clear();
    activeMap = null;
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

function switchLanguage(next: Locale): void {
  if (next === locale) return;
  locale = next;
  try {
    window.localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    // Storage can be unavailable in strict privacy contexts; the switch still works.
  }
  const url = new URL(window.location.href);
  url.searchParams.set('lang', locale);
  window.history.replaceState(
    window.history.state,
    '',
    `${url.pathname}${url.search}${url.hash}`,
  );
  applyStaticTranslations();
  chart.setLanguage();
  populateHeader();
  buildLegend();
  buildIndex();
  if (selectedId) {
    const pathway = pathwayById.get(selectedId);
    if (pathway) renderDetail(pathway);
  } else {
    renderDetailHome();
  }
  if (!searchResultsElement.hidden) {
    renderSearchResults(searchPathways(data, searchInput.value), searchInput.value);
  }
  if (sourcesDialog.open) renderSourcesContent();
  if (mapDialog.open) refreshMapDialogCopy();
  syncSelectionUi();
  syncDocumentTitle();
}

function setupLanguageSwitch(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-locale]').forEach((button) => {
    button.addEventListener('click', () => {
      const next = button.dataset.locale;
      if (isLocale(next ?? null)) switchLanguage(next as Locale);
    });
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
  showNotice(t('noticeUnknown', { raw: state.raw }));
}

function setupRouting(): void {
  window.addEventListener('popstate', applyLocationState);
  window.addEventListener('hashchange', applyLocationState);
  applyLocationState();
}

function setupChart(): void {
  const stage = need<HTMLElement>('#chart-stage');
  chart = createSunburst(stage, data, {
    getLocale: () => locale,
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

function setupMapViewer(): void {
  mapViewer = createMapViewer({
    viewport: mapViewport,
    image: mapImage,
    zoomIn: mapZoomIn,
    zoomOut: mapZoomOut,
    reset: mapZoomReset,
    zoomValue: mapZoomValue,
    error: mapError,
  });
}

function start(): void {
  applyStaticTranslations();
  populateHeader();
  buildLegend();
  buildIndex();
  renderDetailHome();
  setupChart();
  setupMapViewer();
  setupSearch();
  setupIndex();
  setupDetailActions();
  setupDialogs();
  setupControls();
  setupLanguageSwitch();
  setupRouting();
  syncSelectionUi();
  syncDocumentTitle();
}

start();
