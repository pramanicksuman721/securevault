import { defineConfig, devices } from '@playwright/test';

// Browser tests for the web app. Run with: npm run test:e2e
// Set PW_CHANNEL=msedge (or chrome) to use a browser you already have installed.
export default defineConfig({
  testDir: './e2e',
  // The *.pw.mjs name keeps the unit test runner (node --test and bun test) away.
  testMatch: '**/*.pw.mjs',
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel: process.env.PW_CHANNEL || undefined,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'node server.mjs',
    url: 'http://127.0.0.1:4173',
    env: { PORT: '4173' },
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
