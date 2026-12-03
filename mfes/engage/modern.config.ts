import { modernConfig, sharedLibraries } from '../../scripts/federation';

// This package consumes no foreign remote module: nothing to register or stub.
export default modernConfig({
  name: 'mfe_engage',
  entries: { main: { entry: './standalone/index.tsx', disableMount: true } },
  federation: {
    exposes: {
      './CommentThread': './src/exposed/CommentThread.tsx',
      './LikeButton': './src/exposed/LikeButton.tsx',
      './ReblogButton': './src/exposed/ReblogButton.tsx',
      './NotesCount': './src/exposed/NotesCount.tsx',
    },
    remotes: {},
    shared: sharedLibraries({ singleton: true, requiredVersion: false }),
  },
  alias: {},
});
