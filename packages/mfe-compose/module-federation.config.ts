import { createModuleFederationConfig } from '@module-federation/modern-js';

export default createModuleFederationConfig({
  dts: false,
  name: 'funglr_compose',
  filename: 'remoteEntry.js',
  exposes: {
    './ComposeBar': './src/exposed/ComposeBar.tsx',
    './ComposePage': './src/exposed/ComposePage.tsx',
  },
  // Must equal packages/contract/federation-shared.ts: the contract's unit
  // tests read all 7 federation configs and check it (architecture R2).
  shared: {
    react: { singleton: true },
    'react-dom': { singleton: true },
    '@modern-js/runtime/router': { singleton: true },
  },
});
