import { createModuleFederationConfig } from '@module-federation/modern-js';
import { PORTS, type MfeName } from '../../scripts/ports.mjs';

const isProd = process.env.NODE_ENV === 'production';

// Production: MFE builds are served on the page's origin under /mfe/<name>/
// (scripts/serve.mjs). Dev: each MFE's own dev server.
const remoteUrl = (name: MfeName) =>
  isProd
    ? `/mfe/${name}/mf-manifest.json`
    : `http://localhost:${PORTS.dev[`mfe-${name}`]}/mf-manifest.json`;

export default createModuleFederationConfig({
  dts: false,
  name: 'funglr_feed',
  filename: 'remoteEntry.js',
  exposes: {
    './DashboardPage': './src/exposed/DashboardPage.tsx',
  },
  remotes: {
    funglr_compose: `funglr_compose@${remoteUrl('compose')}`,
    funglr_posts: `funglr_posts@${remoteUrl('posts')}`,
  },
  // Must equal packages/contract/federation-shared.ts: the contract's unit
  // tests read all 7 federation configs and check it (architecture R2).
  shared: {
    react: { singleton: true },
    'react-dom': { singleton: true },
    '@modern-js/runtime/router': { singleton: true },
  },
});
