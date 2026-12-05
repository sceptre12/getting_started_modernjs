import { readdirSync } from 'fs';
import { join } from 'path';

import { defineConfig, devices } from '@playwright/test';

// PT-4: the app URL comes from FUNGLR_BASE_URL; `pnpm e2e` starts no server.
const baseURL = process.env.FUNGLR_BASE_URL || 'http://localhost:41090';

// TC-6: the specs are e2e/*.spec.ts. While none exists (u11 alone) the clean
// fixture spec is listed instead, so `playwright test --list` has something to
// list; on a head that has any e2e/*.spec.ts the fixture is ignored.
const hasSpecs = readdirSync(join(__dirname, 'e2e')).some(name =>
  name.endsWith('.spec.ts'),
);
const testMatch = hasSpecs
  ? [join(__dirname, 'e2e', '*.spec.ts')]
  : [join(__dirname, 'e2e', 'support', 'fixtures', 'clean.spec.ts')];

export default defineConfig({
  testDir: 'e2e',
  testMatch,
  forbidOnly: true,
  outputDir: 'e2e/support/.out/test-results',
  reporter: [
    ['list'],
    ['html', { outputFolder: 'e2e/support/.out/report', open: 'never' }],
  ],
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
