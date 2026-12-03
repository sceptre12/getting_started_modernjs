import { modernConfig, sharedLibraries } from '../../scripts/federation';

// This package consumes no foreign remote module: nothing to register or stub.
export default modernConfig({
  name: 'mfe_compose',
  entries: { main: { entry: './standalone/index.tsx', disableMount: true } },
  federation: {
    exposes: {
      './ComposeText': './src/exposed/ComposeText.tsx',
      './ComposeImage': './src/exposed/ComposeImage.tsx',
      './ComposeAudio': './src/exposed/ComposeAudio.tsx',
      './ComposeBar': './src/exposed/ComposeBar.tsx',
    },
    remotes: {},
    shared: sharedLibraries({ singleton: true, requiredVersion: false }),
  },
  alias: {},
});
