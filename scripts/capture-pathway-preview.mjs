import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const baseUrl = (process.env.ATLAS_URL ?? 'http://127.0.0.1:4174/kegg-pathway-atlas/').replace(
  /\/?$/,
  '/',
);
const pathwayId = process.env.ATLAS_PATHWAY_ID ?? 'hsa04110';
const output = path.resolve(process.env.ATLAS_OUTPUT ?? `dist/previews/${pathwayId}.png`);

if (!/^hsa\d{5}$/.test(pathwayId)) {
  throw new Error(`ATLAS_PATHWAY_ID must be a human KEGG pathway ID such as hsa04110; got ${pathwayId}`);
}

await mkdir(path.dirname(output), { recursive: true });
const browser = await chromium.launch();
let failure;

try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();

  console.log(`Opening ${baseUrl}#${pathwayId} …`);
  const response = await page.goto(`${baseUrl}#${pathwayId}`, {
    waitUntil: 'networkidle',
    timeout: 60_000,
  });
  if (!response || response.status() >= 400) {
    throw new Error(`Atlas page did not load successfully (HTTP ${response?.status() ?? 'no response'}).`);
  }

  await page.waitForSelector('.detail-pathway .id-badge', { timeout: 15_000 });
  const selectedId = (await page.locator('.detail-pathway .id-badge').textContent())?.trim();
  if (selectedId !== pathwayId) {
    throw new Error(`Atlas did not select ${pathwayId}; selected ID was ${selectedId ?? 'none'}.`);
  }

  const preview = page.locator('.map-preview-button');
  if ((await preview.count()) !== 1) {
    throw new Error(
      `${pathwayId} has no reviewed open map in this snapshot; refusing to capture a misleading preview.`,
    );
  }

  await page.evaluate(() => document.fonts.ready);
  await preview.click();
  await page.locator('#map-dialog').waitFor({ state: 'visible' });
  await page.waitForFunction(() => {
    const image = document.querySelector('#map-full-image');
    return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0;
  });
  const mapTitle = (await page.locator('#map-title').textContent())?.trim();
  const mapMeta = (await page.locator('#map-meta').textContent())?.trim();

  await page.screenshot({ path: output, animations: 'disabled' });
  console.log(`Wrote ${path.relative(process.cwd(), output)}`);
  console.log(`Map title: ${mapTitle ?? '(unknown)'}`);
  console.log(`Map metadata: ${mapMeta ?? '(unknown)'}`);
} catch (error) {
  failure = error;
} finally {
  await browser.close();
}

if (failure) {
  console.error(String(failure));
  process.exitCode = 1;
}
