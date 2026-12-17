import { defineConfig } from '@playwright/test';

const url = 'http://127.0.0.1:4197/';
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.js',
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 30_000 },
  reporter: 'list',
  use: {
    baseURL: url,
    browserName: 'chromium',
    channel: process.platform === 'win32' ? 'msedge' : undefined,
    viewport: { width: 1380, height: 1050 }
  },
  webServer: {
    cwd: 'dist/Practice kit ₹ December',
    command: 'npm start',
    env: { PORT: '4197' },
    url: url + 'api/state',
    reuseExistingServer: false
  }
});
