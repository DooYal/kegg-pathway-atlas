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

  await expect(page.locator('#detail-content h2')).toHaveText('MAPK signaling pathway');
  await expect(page.locator('.chart-slice[data-node-id="hsa04010"]')).toHaveClass(/is-selected/);
  await expect(page.locator('.chart-center')).toContainText('hsa04010');
  await expect(page.locator('#scope-nav')).toContainText('hsa04010');
  await expect(page).toHaveURL(/#hsa04010$/);
  await expect(page.locator('body')).toHaveAttribute('data-selected-pathway', 'hsa04010');

  await page.reload();
  await expect(page.locator('#detail-content h2')).toHaveText('MAPK signaling pathway');
  await expect(page.locator('.chart-slice[data-node-id="hsa04010"]')).toHaveClass(/is-selected/);
  await expect(page.locator('.chart-center')).toContainText('hsa04010');
  expect(errors).toEqual([]);
});

test('history moves between selected pathways and Escape clears the selection', async ({ page }) => {
  await page.goto('/');
  await selectBySearch(page, 'hsa04010', 'MAPK signaling pathway');
  await selectBySearch(page, 'hsa00010', 'Glycolysis / Gluconeogenesis');
  await expect(page).toHaveURL(/#hsa00010$/);

  await page.goBack();
  await expect(page.locator('#detail-content h2')).toHaveText('MAPK signaling pathway');
  await page.goForward();
  await expect(page.locator('#detail-content h2')).toHaveText('Glycolysis / Gluconeogenesis');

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
  await expect(page.locator('#detail-content h2')).toHaveText('Calcium signaling pathway');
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
  await expect(page.locator('#detail-content h2')).toHaveText('Metabolic pathways');
  await expect(page.locator('.open-map-empty')).toBeVisible();
  await expect(page.locator('.open-map-empty')).toContainText('暂无经验证的开放图谱');
  await expect(page.locator('.map-preview-button')).toHaveCount(0);
  await expect(
    page.locator('#detail-content a[href="https://www.kegg.jp/entry/hsa01100"]'),
  ).toBeVisible();
});

test('a verified open map previews locally and opens in the accessible dialog', async ({ page }) => {
  await page.goto('/#hsa04060');
  await expect(page.locator('#detail-content h2')).toHaveText(
    'Cytokine-cytokine receptor interaction',
  );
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
  await expect(page.locator('#detail-content h2')).toHaveText('Glycolysis / Gluconeogenesis');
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
  await expect(page.locator('#detail-content h2')).toHaveText(
    'Cytokine-cytokine receptor interaction',
  );
  await page
    .locator('.chart-slice[data-node-id="hsa04061"]')
    .evaluate((element) =>
      element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })),
    );
  await expect(page.locator('#detail-content h2')).toHaveText(
    'Viral protein interaction with cytokine and cytokine receptor',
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
  await page.keyboard.press('Enter');
  await expect(page.locator('#detail-content h2')).toHaveText('MAPK signaling pathway');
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
  await selectBySearch(page, 'hsa04020', 'Calcium signaling pathway');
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
  await selectBySearch(page, 'hsa04010', 'MAPK signaling pathway');
  await expect(page.locator('.chart-slice[data-node-id="hsa04010"]')).toHaveClass(/is-selected/);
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
});
