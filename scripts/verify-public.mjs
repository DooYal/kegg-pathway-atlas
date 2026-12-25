import { chromium } from '@playwright/test';

const base = (process.env.ATLAS_PUBLIC_URL ?? 'https://dooyal.github.io/kegg-pathway-atlas/').replace(
  /\/?$/,
  '/',
);
const origin = new URL(base).origin;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: 'zh-CN' });
const errors = [];
const external = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});
page.on('request', (request) => {
  const url = request.url();
  if (/^https?:/.test(url) && new URL(url).origin !== origin) external.push(url);
});

function check(condition, message) {
  if (!condition) throw new Error(message);
}

const first = await page.goto(base, { waitUntil: 'networkidle' });
check(first?.status() === 200, `Expected 200 from home page, got ${first?.status()}`);
await page.locator('#stat-pathways').waitFor();
check((await page.locator('#stat-pathways').textContent())?.trim() === '373', 'Pathway total is 373');
check((await page.locator('#stat-open').textContent())?.trim() === '40', 'Open-map total is 40');
check(
  (await page.locator('.chart-slice[data-kind="pathway"]').count()) === 373,
  'All 373 pathway slices are rendered',
);
check(
  (await page.locator('#chart-center').textContent())?.includes('373'),
  'Center shows the total',
);
check(
  !(await page.locator('body').innerText()).includes('不收门票'),
  'The removed footer copy is absent in Chinese',
);
const previewResponse = await page.request.get(new URL('previews/hsa04110.png', base).href);
check(previewResponse.status() === 200, 'The generated pathway preview responds with 200');
check(
  (previewResponse.headers()['content-type'] ?? '').startsWith('image/png'),
  'The generated pathway preview is served as image/png',
);
check((await previewResponse.body()).length > 10_000, 'The generated pathway preview is not empty');

await page.goto('about:blank');
const linked = await page.goto(`${base}#hsa04060`, { waitUntil: 'networkidle' });
check(linked?.status() === 200, 'Deep link responds with 200');
await page.waitForFunction(
  () => document.querySelector('#detail-content h2')?.textContent === '细胞因子-细胞因子受体相互作用',
);
check(
  (await page.locator('#detail-content h2').textContent())?.trim() ===
    '细胞因子-细胞因子受体相互作用',
  'Deep link selects the expected pathway',
);
check(
  (await page
    .locator('.chart-slice[data-node-id="hsa04060"]')
    .getAttribute('class'))?.includes('is-selected') === true,
  'Deep link highlights the matching slice',
);
const preview = page.locator('.map-preview-button');
check((await preview.count()) === 1, 'Verified open map preview is present');
check(
  await preview
    .locator('img')
    .evaluate((image) => image.complete && image.naturalWidth > 0),
  'Bundled CC0 preview image decodes',
);
await preview.click();
await page.locator('#map-dialog').waitFor({ state: 'visible' });
check(
  (await page.locator('#map-source-link').getAttribute('href')) ===
    'https://pathway-viewer.toolforge.org/?id=WP5473',
  'Official WikiPathways viewer link is present',
);
await page.waitForFunction(
  () => {
    const image = document.querySelector('#map-full-image');
    return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0;
  },
);
check(
  (await page.locator('#map-zoom-value').textContent())?.trim() === '100%',
  'Open map starts fitted at 100%',
);
const fittedTransform = await page.locator('#map-full-image').evaluate((element) => element.style.transform);
await page.locator('#map-zoom-in').click();
check(
  (await page.locator('#map-zoom-value').textContent())?.trim() === '125%',
  'Open map zoom-in changes the displayed scale',
);
check(
  (await page.locator('#map-full-image').evaluate((element) => element.style.transform)) !==
    fittedTransform,
  'Open map zoom-in changes the rendered image',
);
await page.locator('#map-zoom-reset').click();
check(
  (await page.locator('#map-zoom-value').textContent())?.trim() === '100%',
  'Fit button restores the fitted view',
);
await page.keyboard.press('Escape');

await page.locator('[data-locale="en"]').click();
await page.waitForFunction(
  () =>
    document.querySelector('#detail-content h2')?.textContent ===
    'Cytokine-cytokine receptor interaction',
);
check(
  (await page.locator('h1').textContent())?.replace(/\s+/g, ' ').trim() === 'Human Pathway Atlas',
  'English switch localizes the hero heading',
);
check(
  (await page.locator('html').getAttribute('lang')) === 'en',
  'English switch updates the document language',
);
check(page.url().includes('lang=en#hsa04060'), 'Language is carried in the shareable URL');
check(
  !(await page.locator('body').innerText()).includes('No ticket'),
  'The removed footer copy is absent in English',
);

await page.goto('about:blank');
const bad = await page.goto(`${base}#hsa99999`, { waitUntil: 'networkidle' });
check(bad?.status() === 200, 'Unknown hash still loads the page');
await page.locator('#notice').waitFor({ state: 'visible' });
check(
  (await page.locator('#notice').textContent())?.includes('hsa99999'),
  'Unknown hash explains the problem',
);

check(external.length === 0, `No third-party requests on initial load: ${external.join(', ')}`);
check(errors.length === 0, `No browser errors: ${errors.join(' | ')}`);
await browser.close();
console.log(
  'Public bilingual atlas OK: 200, 373 slices, #hsa04060 selection, Chinese and English switch, CC0 preview with zoom/reset, unknown-hash message, no external requests.',
);
