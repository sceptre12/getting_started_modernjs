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
  name: 'mfe_feed',
  entries: { main: { entry: './standalone/index.tsx', disableMount: true } },
  federation: {
    exposes: {
      './Dashboard': './src/exposed/Dashboard.tsx',
    },
    remotes: stubbed
      ? {}
      : {
          mfe_compose: remoteEntry('mfe_compose'),
          mfe_posts: remoteEntry('mfe_posts'),
        },
    shared: sharedLibraries({ singleton: true, requiredVersion: false }),
  },
  alias: stubbed
    ? {
        'mfe_compose/ComposeBar': path.join(
          __dirname,
          'standalone/stubs/ComposeBar.tsx',
        ),
        'mfe_posts/PostCard': path.join(
          __dirname,
          'standalone/stubs/PostCard.tsx',
        ),
      }
    : {},
});
