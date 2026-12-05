import { defineConfig } from 'vitest/config';

// Runs the shared package tests when vitest starts in this folder. It reuses
// the root setup file (TC-5); it adds no setup of its own.
export default defineConfig({
  esbuild: {
    jsx: 'automatic',
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['../../vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
