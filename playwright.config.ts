import { defineConfig, devices } from '@playwright/test';
import { PORTS } from './scripts/ports.mjs';

export default defineConfig({
  testDir: 'e2e',
  retries: 0,
  forbidOnly: true,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? `http://localhost:${PORTS.composed}`,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
