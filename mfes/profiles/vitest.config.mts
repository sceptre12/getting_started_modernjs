import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  oxc: { jsx: { runtime: 'automatic' } },
  resolve: {
    alias: {
      // the real remote exists only under federation; unit tests render the stub
      'mfe_posts/PostCard': path.join(
        __dirname,
        'standalone/stubs/PostCard.tsx',
      ),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'standalone/**/*.test.{ts,tsx}'],
  },
});
