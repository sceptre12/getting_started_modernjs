import path from 'node:path';
import { defineConfig } from 'vitest/config';

const stub = (name: string) =>
  path.join(__dirname, 'standalone/stubs', `${name}.tsx`);

export default defineConfig({
  oxc: { jsx: { runtime: 'automatic' } },
  resolve: {
    // foreign remotes resolve to their stubs under test (tests mock them per file)
    alias: {
      'mfe_compose/ComposeBar': stub('ComposeBar'),
      'mfe_posts/PostCard': stub('PostCard'),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'standalone/**/*.test.{ts,tsx}'],
  },
});
