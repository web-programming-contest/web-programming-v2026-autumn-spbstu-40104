import {defineConfig} from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: {timeout: 10_000},
  reporter: [['list']],
  use: {
    baseURL: process.env.GH_BASE_URL ?? 'http://localhost:8080',
    channel: process.env.GH_BROWSER_CHANNEL ?? 'chrome',
    viewport: {width: 1440, height: 1000},
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
