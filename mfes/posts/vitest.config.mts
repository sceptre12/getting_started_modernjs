import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  oxc: { jsx: { runtime: 'automatic' } },
  resolve: {
    // unit tests resolve mfe_engage/* to the standalone stubs (ui-names strings; not compared with the real remote here)
    alias: ['CommentThread', 'LikeButton', 'ReblogButton', 'NotesCount'].map(
      (m) => ({
        find: `mfe_engage/${m}`,
        replacement: path.join(__dirname, `standalone/stubs/${m}.tsx`),
      }),
    ),
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'standalone/**/*.test.{ts,tsx}'],
  },
});
