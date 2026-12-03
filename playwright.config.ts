import { defineConfig } from '@playwright/test';

// The composed serve URL: the shell listens on FUNGLR_PORT_BASE (41000 when unset).
const baseURL =
  process.env.E2E_BASE_URL ??
  `http://localhost:${process.env.FUNGLR_PORT_BASE ?? 41000}`;

export default defineConfig({
  testDir: 'e2e',
  timeout: 60000,
  expect: { timeout: 10000 },
  reporter: 'list',
  use: { baseURL },
});
