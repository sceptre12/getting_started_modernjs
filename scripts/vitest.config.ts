import { URL } from 'node:url';
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

// Tests that need dist/ or live servers: run by `pnpm check:build`, never by
// the root `pnpm test` (contracts/toolchain.md TC-5).
export default defineConfig({
  root: fileURLToPath(new URL('..', import.meta.url)),
  test: {
    environment: 'node',
    include: ['scripts/**/*.test.ts'],
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
