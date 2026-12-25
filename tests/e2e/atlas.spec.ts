import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const ORIGIN = 'http://127.0.0.1:4173';

function capturePageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

async function selectBySearch(page: Page, query: string, expectedTitle?: string): Promise<void> {
  await page.locator('#pathway-search').fill(query);
  await expect(page.locator('.search-result').first()).toBeVisible();
  await page.locator('#pathway-search').press('Enter');
  if (expectedTitle) {
    await expect(page.locator('#detail-content h2')).toHaveText(expectedTitle);
  }
}

test('loads one map of all 373 pathways without third-party requests', async ({ page }) => {
  const errors = capturePageErrors(page);
  const external: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (/^https?:/.test(url) && new URL(url).origin !== ORIGIN) external.push(url);
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: '人类通路图谱' })).toBeVisible();
  await expect(page.locator('#stat-pathways')).toHaveText('373');
  await expect(page.locator('#stat-open')).toHaveText('40');
  await expect(page.locator('.chart-slice[data-kind="pathway"]')).toHaveCount(373);
  await expect(page.locator('.category-button')).toHaveCount(6);
  await expect(page.locator('#chart-center')).toContainText('373');
  await expect(page.locator('#chart-center')).toBeDisabled();
  await expect(page.locator('#detail-content h2')).toHaveText('从一条 ID 开始。');
  await expect(page.locator('.site-footer')).not.toContainText('不收门票');
  await expect(page.locator('.site-footer')).toContainText('Deepseek');
  await expect(page.locator('.site-footer')).not.toContainText('DooYal');
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test('searching an ID selects, highlights, updates the URL and survives reload', async ({ page }) => {
  const errors = capturePageErrors(page);
  await page.goto('/');
  await page.locator('#pathway-search').fill('hsa04010');
  await expect(page.locator('.search-result')).toHaveCount(1);
  await expect(page.locator('.search-result')).toContainText('MAPK signaling pathway');
  await page.locator('#pathway-search').press('Enter');

  await expect(page.locator('#detail-content h2')).toHaveText('MAPK 信号通路');
  await expect(page.locator('.chart-slice[data-node-id="hsa04010"]')).toHaveClass(/is-selected/);
  await expect(page.locator('.chart-center')).toContainText('hsa04010');
  await expect(page.locator('#scope-nav')).toContainText('hsa04010');
  await expect(page).toHaveURL(/#hsa04010$/);
  await expect(page.locator('body')).toHaveAttribute('data-selected-pathway', 'hsa04010');

  await page.reload();
  await expect(page.locator('#detail-content h2')).toHaveText('MAPK 信号通路');
  await expect(page.locator('.chart-slice[data-node-id="hsa04010"]')).toHaveClass(/is-selected/);
  await expect(page.locator('.chart-center')).toContainText('hsa04010');
  expect(errors).toEqual([]);
});

test('a gene symbol finds reviewed pathways and exposes the matching genes', async ({ page }) => {
  const errors = capturePageErrors(page);
  await page.goto('/');
  await page.locator('#pathway-search').fill('tp53');
  await expect(page.locator('.search-result')).toHaveCount(8);
  await expect(page.locator('.search-result').first()).toContainText('hsa04110');
  await expect(page.locator('.search-result').first()).toContainText('基因匹配 TP53');
  await page.locator('#pathway-search').press('Enter');
  await expect(page.locator('#detail-content h2')).toHaveText('细胞周期');

  const genes = page.locator('#detail-content .gene-index').first();
  await expect(genes.locator('summary')).toContainText('开放图中的基因 · 120');
  await genes.locator('summary').click();
  await expect(genes.locator('[data-gene-query="TP53"]')).toBeVisible();
  await expect(genes.locator('[data-gene-query="CDK2"]')).toBeVisible();
  await genes.locator('[data-gene-query="CDK2"]').click();

  await expect(page.locator('#pathway-search')).toHaveValue('CDK2');
  await expect(page.locator('#pathway-search')).toBeFocused();
  await expect(page.locator('.search-result')).toHaveCount(3);
  await expect(page.locator('.search-result').first()).toContainText('基因匹配 CDK2');
  expect(errors).toEqual([]);
});

test('history moves between selected pathways and Escape clears the selection', async ({ page }) => {
  await page.goto('/');
  await selectBySearch(page, 'hsa04010', 'MAPK 信号通路');
  await selectBySearch(page, 'hsa00010', '糖酵解 / 糖异生');
  await expect(page).toHaveURL(/#hsa00010$/);

  await page.goBack();
  await expect(page.locator('#detail-content h2')).toHaveText('MAPK 信号通路');
  await page.goForward();
  await expect(page.locator('#detail-content h2')).toHaveText('糖酵解 / 糖异生');

  await page.locator('#detail-content h2').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('body')).toHaveAttribute('data-selected-pathway', '');
  await expect(page.locator('#detail-content h2')).toHaveText('从一条 ID 开始。');
  await expect(page).not.toHaveURL(/#hsa/);
});

test('a category legend button focuses the category and the center returns to the full map', async ({
  page,
}) => {
  await page.goto('/');
  const metabolism = page.locator('.category-button[data-category-id="metabolism"]');
  await metabolism.click();
  await expect(metabolism).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#scope-nav')).toContainText('代谢');
  await expect(page.locator('#center-value')).toHaveText('95');
  await expect(page.locator('.chart-slice[data-node-id="metabolism"]')).toBeVisible();

  await page.locator('#chart-center').click();
  await expect(metabolism).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#center-value')).toHaveText('373');
});

test('a deep link restores a pathway and an unknown ID fails softly', async ({ page }) => {
  await page.goto('/#hsa04020');
  await expect(page.locator('#detail-content h2')).toHaveText('钙信号通路');
  await expect(page.locator('.chart-slice[data-node-id="hsa04020"]')).toHaveClass(/is-selected/);

  await page.goto('/#hsa99999');
  await expect(page.locator('#notice')).toBeVisible();
  await expect(page.locator('#notice')).toContainText('没有找到通路');
  await expect(page.locator('#notice')).toContainText('hsa99999');
  await expect(page.locator('body')).toHaveAttribute('data-selected-pathway', '');
  await expect(page.locator('#center-value')).toHaveText('373');
});

test('a pathway without a verified open map says so instead of showing a broken image', async ({
  page,
}) => {
  await page.goto('/#hsa01100');
  await expect(page.locator('#detail-content h2')).toHaveText('代谢通路');
  await expect(page.locator('.open-map-empty')).toBeVisible();
  await expect(page.locator('.open-map-empty')).toContainText('暂无经验证的开放图谱');
  await expect(page.locator('.map-preview-button')).toHaveCount(0);
  await expect(
    page.locator('#detail-content a[href="https://www.kegg.jp/entry/hsa01100"]'),
  ).toBeVisible();
});

test('a verified open map previews locally and opens in the accessible dialog', async ({ page }) => {
  await page.goto('/#hsa04060');
  await expect(page.locator('#detail-content h2')).toHaveText('细胞因子-细胞因子受体相互作用');
  await expect(page.locator('.open-map-caption__title')).toHaveText(
    'Cytokine-cytokine receptor interaction',
  );
  const preview = page.locator('.map-preview-button');
  await expect(preview).toHaveCount(1);
  await expect(preview.locator('img')).toHaveAttribute('src', /open-maps\/WP5473\.svg$/);
  await expect
    .poll(() =>
      preview
        .locator('img')
        .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
    )
    .toBe(true);

  await preview.click();
  const dialog = page.locator('#map-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('WP5473');
  await expect(dialog).toContainText('CC0');
  await expect(page.locator('#map-full-image')).toHaveAttribute('src', /open-maps\/WP5473\.svg$/);
  await expect(page.locator('#map-source-link')).toHaveAttribute(
    'href',
    'https://pathway-viewer.toolforge.org/?id=WP5473',
  );
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('an open map supports in-site zoom, pan, keyboard reset, and a clean reopen', async ({
  page,
}) => {
  const errors = capturePageErrors(page);
  await page.goto('/#hsa04060');
  await page.locator('.map-preview-button').click();
  const dialog = page.locator('#map-dialog');
  const viewport = page.locator('#map-viewport');
  const image = page.locator('#map-full-image');
  const zoomValue = page.locator('#map-zoom-value');
  await expect(dialog).toBeVisible();
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBeGreaterThan(0);
  await expect(zoomValue).toHaveText('100%');
  await expect(page.locator('#map-zoom-out')).toBeDisabled();

  const initialTransform = await image.evaluate((element) => element.style.transform);
  await page.locator('#map-zoom-in').click();
  await expect(zoomValue).toHaveText('125%');
  await expect(page.locator('#map-zoom-out')).toBeEnabled();
  const zoomedTransform = await image.evaluate((element) => element.style.transform);
  expect(zoomedTransform).not.toBe(initialTransform);

  const box = await viewport.boundingBox();
  if (!box) throw new Error('Map viewport has no layout box');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 60, box.y + box.height / 2 - 40, { steps: 5 });
  await page.mouse.up();
  await expect
    .poll(() => image.evaluate((element) => element.style.transform))
    .not.toBe(zoomedTransform);

  await viewport.focus();
  await page.keyboard.press('0');
  await expect(zoomValue).toHaveText('100%');
  await expect(page.locator('#map-zoom-out')).toBeDisabled();
  expect(await image.evaluate((element) => element.style.transform)).toBe(initialTransform);

  await page.keyboard.press('+');
  await expect(zoomValue).toHaveText('125%');
  const beforeKeyboardPan = await image.evaluate((element) => element.style.transform);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  expect(await image.evaluate((element) => element.style.transform)).not.toBe(beforeKeyboardPan);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page.locator('.map-preview-button').click();
  await expect(dialog).toBeVisible();
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBeGreaterThan(0);
  await expect(zoomValue).toHaveText('100%');
  await expect(page.locator('#map-zoom-out')).toBeDisabled();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page.locator('[data-locale="en"]').click();
  await page.locator('.map-preview-button').click();
  await expect(dialog).toBeVisible();
  await expect(page.locator('#map-zoom-in')).toHaveAttribute('aria-label', 'Zoom into open map');
  await expect(page.locator('#map-zoom-hint')).toContainText('Drag to pan');
  expect(errors).toEqual([]);
});

test('an unavailable open map shows a fallback message and keeps its source link', async ({
  page,
}) => {
  await page.route('**/open-maps/WP5473.svg', (route) =>
    route.fulfill({ status: 404, contentType: 'text/plain', body: '' }),
  );
  await page.goto('/#hsa04060');
  await page.locator('.map-preview-button').click();
  await expect(page.locator('#map-dialog')).toBeVisible();
  await expect(page.locator('#map-error')).toBeVisible();
  await expect(page.locator('#map-error')).toContainText('开放图谱加载失败');
  await expect(page.locator('#map-zoom-value')).toHaveText('—');
  await expect(page.locator('#map-zoom-in')).toBeDisabled();
  await expect(page.locator('#map-zoom-out')).toBeDisabled();
  await expect(page.locator('#map-source-link')).toHaveAttribute(
    'href',
    'https://pathway-viewer.toolforge.org/?id=WP5473',
  );
});

test('the complete index filters and selects a pathway with the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.locator('#open-index').click();
  const dialog = page.locator('#index-dialog');
  await expect(dialog).toBeVisible();
  await expect(page.locator('#index-list [data-index-pathway]')).toHaveCount(373);
  await page.locator('#index-filter').fill('hsa00010');
  await expect(page.locator('#index-list [data-index-pathway]')).toHaveCount(1);
  await expect(page.locator('#index-count')).toHaveText('1 / 373');
  await page.locator('#index-list [data-index-pathway="hsa00010"]').press('Enter');
  await expect(dialog).toBeHidden();
  await expect(page.locator('#detail-content h2')).toHaveText('糖酵解 / 糖异生');
  await expect(page).toHaveURL(/#hsa00010$/);
});

test('chart slices, leaf clicks, and zoom controls respond to input', async ({ page }) => {
  await page.goto('/');
  const world = page.locator('.chart__world');
  const beforeZoom = await world.getAttribute('transform');
  await page.locator('#zoom-in').click();
  await expect.poll(() => world.getAttribute('transform')).not.toBe(beforeZoom);
  await page.locator('#reset-zoom').click();
  await expect.poll(() => world.getAttribute('transform')).toMatch(/translate\(0,0\) scale\(1\)/);

  await page
    .locator('.chart-slice[data-node-id="metabolism"]')
    .evaluate((element) =>
      element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })),
    );
  await expect(page.locator('#scope-nav')).toContainText('代谢');
  await expect(page.locator('#center-value')).toHaveText('95');

  await page.goto('/#hsa04060');
  await expect(page.locator('#detail-content h2')).toHaveText('细胞因子-细胞因子受体相互作用');
  await page
    .locator('.chart-slice[data-node-id="hsa04061"]')
    .evaluate((element) =>
      element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })),
    );
  await expect(page.locator('#detail-content h2')).toHaveText(
    '病毒蛋白与细胞因子及细胞因子受体的相互作用',
  );
  await expect(page).toHaveURL(/#hsa04061$/);
});

test('slash focuses search and arrow keys choose a result', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('/');
  await expect(page.locator('#pathway-search')).toBeFocused();
  await page.keyboard.type('mapk');
  await expect(page.locator('.search-result').first()).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.search-result').nth(1)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('.search-result').first()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await expect(page.locator('#detail-content h2')).toHaveText('MAPK 信号通路');
  await expect(page).toHaveURL(/#hsa04010$/);
});

test('mobile viewport keeps the page within the viewport and the chart usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('.chart-slice[data-kind="pathway"]')).toHaveCount(373);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
  await selectBySearch(page, 'hsa04020', '钙信号通路');
  await expect(page.locator('.chart-center')).toBeVisible();
  await expect(page.locator('#detail-content h2')).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
});

test('reduced-motion preference does not block the interaction', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await selectBySearch(page, 'hsa04010', 'MAPK 信号通路');
  await expect(page.locator('.chart-slice[data-node-id="hsa04010"]')).toHaveClass(/is-selected/);
});

test('switches the complete interface, names and dialogs between Chinese and English', async ({
  page,
}) => {
  await page.goto('/#hsa04060');
  await expect(page.locator('#detail-content h2')).toHaveText('细胞因子-细胞因子受体相互作用');
  await page.locator('[data-locale="en"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('h1')).toHaveText('Human Pathway Atlas');
  await expect(page.locator('#detail-content h2')).toHaveText(
    'Cytokine-cytokine receptor interaction',
  );
  await expect(page.locator('#detail-content .detail-pathway__alt')).toHaveText(
    '细胞因子-细胞因子受体相互作用',
  );
  await expect(page.locator('#open-index')).toContainText('Full index');
  await expect(page.locator('#open-sources')).toContainText('Methods & data');
  await expect(page.locator('.site-footer')).not.toContainText('No ticket');
  await expect(page).toHaveURL(/\?lang=en#hsa04060$/);

  await page.locator('#open-index').click();
  await expect(page.locator('#index-title')).toHaveText('Lay out all 373 IDs');
  await expect(page.locator('#index-filter')).toHaveAttribute('placeholder', 'ID, name, or category');
  await page.keyboard.press('Escape');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#detail-content h2')).toHaveText(
    'Cytokine-cytokine receptor interaction',
  );

  await page.locator('#pathway-search').fill('糖酵解');
  await expect(page.locator('.search-result').first()).toContainText('Glycolysis / Gluconeogenesis');
  await page.locator('#pathway-search').press('Enter');
  await expect(page.locator('#detail-content h2')).toHaveText('Glycolysis / Gluconeogenesis');
  await expect(page.locator('#detail-content .detail-pathway__alt')).toHaveText('糖酵解 / 糖异生');

  await page.locator('[data-locale="zh"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await expect(page.locator('#detail-content h2')).toHaveText('糖酵解 / 糖异生');
  await expect(page.locator('h1')).toHaveText('人类通路图谱');
});

test('the page has no serious or critical automated accessibility violations', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Axe runs in Chromium to keep the browser matrix quick');
  await page.goto('/');
  const initial = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    initial.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact ?? '')),
    JSON.stringify(initial.violations, null, 2),
  ).toEqual([]);

  await page.goto('/#hsa04060');
  const selected = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    selected.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact ?? '')),
    JSON.stringify(selected.violations, null, 2),
  ).toEqual([]);

  await page.locator('#detail-content .gene-index summary').first().click();
  const expandedGenes = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    expandedGenes.violations.filter((violation) =>
      ['serious', 'critical'].includes(violation.impact ?? ''),
    ),
    JSON.stringify(expandedGenes.violations, null, 2),
  ).toEqual([]);

  await page.locator('.map-preview-button').click();
  await expect(page.locator('#map-dialog')).toBeVisible();
  const openMap = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    openMap.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact ?? '')),
    JSON.stringify(openMap.violations, null, 2),
  ).toEqual([]);
  await page.keyboard.press('Escape');

  await page.locator('[data-locale="en"]').click();
  await expect(page.locator('#detail-content h2')).toHaveText(
    'Cytokine-cytokine receptor interaction',
  );
  const english = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    english.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact ?? '')),
    JSON.stringify(english.violations, null, 2),
  ).toEqual([]);
});
