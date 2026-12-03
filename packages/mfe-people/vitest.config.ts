import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  resolve: {
    // Remote modules (funglr_<mfe>/<Exposed>) exist only at runtime; unit
    // tests replace every one with a local stub.
    alias: [
      {
        find: /^funglr_[a-z]+\/[A-Za-z]+$/,
        replacement: path.resolve(__dirname, 'tests/remote-stub.tsx'),
      },
    ],
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['fake-indexeddb/auto'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});
