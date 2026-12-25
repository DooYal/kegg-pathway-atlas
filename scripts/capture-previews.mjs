import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const base = process.env.ATLAS_URL ?? 'http://127.0.0.1:4174/kegg-pathway-atlas/';
const output = 'docs/screenshots';
await mkdir(output, { recursive: true });

const browser = await chromium.launch();
const desktop = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
  locale: 'zh-CN',
});
const page = await desktop.newPage();
await page.goto(base, { waitUntil: 'networkidle' });
await page.waitForTimeout(650);
await page.evaluate(() => window.scrollTo(0, 0));
await page.screenshot({ path: `${output}/atlas-overview.png`, fullPage: true });
await page.locator('#chart-stage').screenshot({ path: `${output}/atlas-chart.png` });

await page.locator('#pathway-search').fill('TP53');
await page.locator('.search-result').first().waitFor();
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(250);
await page.screenshot({ path: `${output}/atlas-gene-search.png` });
await page.locator('#pathway-search').fill('');

await page.goto(`${base}#hsa04060`, { waitUntil: 'networkidle' });
await page.waitForTimeout(950);
await page.evaluate(() => window.scrollTo(0, 0));
await page.screenshot({ path: `${output}/atlas-selected.png`, fullPage: true });

await page.locator('#open-index').click();
await page.waitForTimeout(250);
await page.screenshot({ path: `${output}/atlas-index.png` });
await page.keyboard.press('Escape');

await page.locator('.map-preview-button').click();
await page.waitForFunction(() => {
  const image = document.querySelector('#map-full-image');
  return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0;
});
await page.screenshot({ path: `${output}/atlas-open-map.png` });
await page.keyboard.press('Escape');
await desktop.close();

const desktopEnglish = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
  locale: 'en-US',
});
const englishPage = await desktopEnglish.newPage();
await englishPage.goto(base, { waitUntil: 'networkidle' });
await englishPage.waitForTimeout(650);
await englishPage.evaluate(() => window.scrollTo(0, 0));
await englishPage.screenshot({ path: `${output}/atlas-overview-en.png`, fullPage: true });
await englishPage.locator('#chart-stage').screenshot({ path: `${output}/atlas-chart-en.png` });

await englishPage.goto(`${base}#hsa04060`, { waitUntil: 'networkidle' });
await englishPage.waitForTimeout(950);
await englishPage.evaluate(() => window.scrollTo(0, 0));
await englishPage.screenshot({ path: `${output}/atlas-selected-en.png`, fullPage: true });
await desktopEnglish.close();

const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  locale: 'zh-CN',
});
const phone = await mobile.newPage();
await phone.goto(base, { waitUntil: 'networkidle' });
await phone.waitForTimeout(650);
await phone.screenshot({ path: `${output}/atlas-mobile.png`, fullPage: true });
await mobile.close();
await browser.close();

console.log(`Wrote preview screenshots to ${output}`);
