import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://localhost:3000';
// A second server on its own port and its own database, so a server already running on 5000 (and its data) is never touched.
export const REAL_API = 'http://localhost:5001';
const TEST_DB = 'mongodb://127.0.0.1:27017/bugflow_e2e_test';

export default defineConfig({
  testDir: './test/e2e-real',
  // One database for all tests.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npx tsx src/index.ts',
      cwd: '../server',
      url: `${REAL_API}/api/health`,
      env: { PORT: '5001', MONGODB_URI: TEST_DB, CLIENT_URL: baseURL, NODE_ENV: 'test' },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'npm run dev:client',
      url: baseURL,
      env: { BROWSER: 'none' },
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
