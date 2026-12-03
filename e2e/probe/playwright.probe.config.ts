import { defineConfig } from '@playwright/test';

const baseURL =
  process.env.E2E_BASE_URL ??
  `http://localhost:${process.env.FUNGLR_PORT_BASE ?? 41000}`;

// Run only from the proving commit: playwright test -c e2e/probe/playwright.probe.config.ts
export default defineConfig({
  testDir: '.',
  testMatch: '*.probe.ts',
  timeout: 60000,
  expect: { timeout: 10000 },
  reporter: 'list',
  use: { baseURL },
});
