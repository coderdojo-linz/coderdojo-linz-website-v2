import { defineConfig, devices } from '@playwright/test';

// Two runs at the same time need two ports: E2E_PORT=4398 npm run e2e -- --project phone
const PORT = Number(process.env['E2E_PORT'] ?? 4399);
export const STATE = `.cloudflare/e2e-${PORT}`;

// Tests the finished build: npm run build && npm run e2e
export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/setup.ts',
  workers: 1, // all tests share one local database
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  timeout: 20_000,
  // A browser far away from Vienna must show the same times.
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure', locale: 'de-AT', timezoneId: 'America/New_York' },
  webServer: {
    command: `node node_modules/.bin/astro preview --port ${PORT}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: false,
    env: { E2E_STATE: STATE },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    // The narrowest screen we support.
    { name: 'phone', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 640 } } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
});
