import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

const channel = process.platform === 'win32' ? 'msedge' :
  process.platform === 'darwin' && existsSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    ? 'chrome' : undefined;
const baseURL = 'http://127.0.0.1:4174';

export default defineConfig({
  testDir: './tests/ui',
  workers: 1,
  reporter: 'list',
  use: {
    baseURL, channel: process.env.PW_CHANNEL || channel,
    viewport: { width: 1360, height: 1050 },
    screenshot: 'only-on-failure'
  },
  webServer: {
    command: 'node server/index.js',
    env: { PORT: '4174' },
    url: `${baseURL}/api/claims`,
    reuseExistingServer: false
  }
});
