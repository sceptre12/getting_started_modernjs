import path from 'path';
import {
  modernConfig,
  remoteEntry,
  sharedLibraries,
} from '../../scripts/federation';

// FUNGLR_STUBS=1: every consumed foreign remote module is aliased to its stub in standalone/stubs/.
// Without it the real remotes are registered; their entry URLs resolve at runtime from FUNGLR_PORT_BASE.
const stubbed = process.env.FUNGLR_STUBS === '1';

export default modernConfig({
  name: 'mfe_posts',
  entries: { main: { entry: './standalone/index.tsx', disableMount: true } },
  federation: {
    exposes: {
      './PostCard': './src/exposed/PostCard.tsx',
      './PostPage': './src/exposed/PostPage.tsx',
    },
    remotes: stubbed
      ? {}
      : {
          mfe_engage: remoteEntry('mfe_engage'),
        },
    shared: sharedLibraries({ singleton: true, requiredVersion: false }),
  },
  alias: stubbed
    ? {
        'mfe_engage/CommentThread': path.join(
          __dirname,
          'standalone/stubs/CommentThread.tsx',
        ),
        'mfe_engage/LikeButton': path.join(
          __dirname,
          'standalone/stubs/LikeButton.tsx',
        ),
        'mfe_engage/ReblogButton': path.join(
          __dirname,
          'standalone/stubs/ReblogButton.tsx',
        ),
        'mfe_engage/NotesCount': path.join(
          __dirname,
          'standalone/stubs/NotesCount.tsx',
        ),
      }
    : {},
});
