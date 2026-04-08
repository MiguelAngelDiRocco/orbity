import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const TEST_PORT = 3001;
const BASE_URL = `http://localhost:${TEST_PORT}`;
// Playwright needs a URL that returns 200 (root redirects via i18n → 307)
const READY_URL = `${BASE_URL}/es/login`;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: process.env.CI ? 2 : 0,
  workers: 1, // serial — tests share DB state
  reporter: [['list'], ['html', { open: 'never' }]],
  globalSetup: './e2e/global-setup.ts',
  globalTeardown: './e2e/global-teardown.ts',

  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  webServer: {
    command: `next dev --port ${TEST_PORT}`,
    url: READY_URL,
    reuseExistingServer: true,
    timeout: 120_000,
    env: {
      // Override DATABASE_URL so the dev server uses the test DB
      DATABASE_URL: process.env.DATABASE_URL_TEST ?? '',
    },
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
