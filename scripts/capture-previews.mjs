import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const base = process.env.ATLAS_URL ?? 'http://127.0.0.1:4174/kegg-pathway-atlas/';
const output = 'docs/screenshots';
await mkdir(output, { recursive: true });

const browser = await chromium.launch();
const desktop = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
const page = await desktop.newPage();
await page.goto(base, { waitUntil: 'networkidle' });
await page.waitForTimeout(650);
await page.screenshot({ path: `${output}/atlas-overview.png`, fullPage: true });

await page.goto(`${base}#hsa04060`, { waitUntil: 'networkidle' });
await page.waitForTimeout(950);
await page.screenshot({ path: `${output}/atlas-selected.png`, fullPage: true });

await page.locator('#open-index').click();
await page.waitForTimeout(250);
await page.screenshot({ path: `${output}/atlas-index.png` });
await page.keyboard.press('Escape');

await page.locator('.map-preview-button').click();
await page.waitForTimeout(300);
await page.screenshot({ path: `${output}/atlas-open-map.png` });
await page.keyboard.press('Escape');
await desktop.close();

const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
});
const phone = await mobile.newPage();
await phone.goto(base, { waitUntil: 'networkidle' });
await phone.waitForTimeout(650);
await phone.screenshot({ path: `${output}/atlas-mobile.png`, fullPage: true });
await mobile.close();
await browser.close();

console.log(`Wrote preview screenshots to ${output}`);
