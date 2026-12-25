import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  timeout: 45_000,
  expect: { timeout: 7_000 },
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173/kegg-pathway-atlas/',
    locale: 'zh-CN',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173/kegg-pathway-atlas/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    // Playwright's Windows WebKit binary needs system DLLs that are not
    // present on every developer machine. Linux CI runs the WebKit project.
    ...(process.platform === 'win32' && !process.env.ATLAS_TEST_WEBKIT
      ? []
      : [{ name: 'webkit', use: { ...devices['Desktop Safari'] } }]),
  ],
});
