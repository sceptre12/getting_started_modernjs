import { createModuleFederationConfig } from '@module-federation/modern-js';
import { MFES, PORTS } from '../../scripts/ports.mjs';

const isProd = process.env.NODE_ENV === 'production';

// Production: every MFE build is served on the app's own origin under
// /mfe/<name>/ (scripts/serve.mjs). Dev: each MFE's own dev server.
const remoteUrl = (name: string) =>
  isProd
    ? `/mfe/${name}/mf-manifest.json`
    : `http://localhost:${
        PORTS.dev[`mfe-${name}` as keyof typeof PORTS.dev]
      }/mf-manifest.json`;

export default createModuleFederationConfig({
  dts: false,
  name: 'shell',
  // The host exposes nothing: no remoteEntry.js and no mf-manifest.json.
  manifest: false,
  remotes: Object.fromEntries(
    MFES.map(name => [`funglr_${name}`, `funglr_${name}@${remoteUrl(name)}`]),
  ),
  // Must equal packages/contract/federation-shared.ts: the contract's unit
  // tests read all 7 federation configs and check it (architecture R2).
  shared: {
    react: { singleton: true },
    'react-dom': { singleton: true },
    '@modern-js/runtime/router': { singleton: true },
  },
});
