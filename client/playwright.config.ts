import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://localhost:3000';

export default defineConfig({
  testDir: './test/e2e',
  forbidOnly: !!process.env.CI,
  // More workers made the dev server slow and some tests failed.
  workers: 2,
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev:client',
    url: baseURL,
    env: { BROWSER: 'none' },
    // Uses the dev server that is already running, if there is one.
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
