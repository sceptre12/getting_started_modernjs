import { appTools, defineConfig } from '@modern-js/app-tools';
import { moduleFederationPlugin } from '@module-federation/modern-js';
import { PORTS } from '../../scripts/ports.mjs';

const isProd = process.env.NODE_ENV === 'production';

// https://modernjs.dev/en/configure/app/usage
export default defineConfig({
  runtime: { router: true },
  dev: { port: PORTS.dev['mfe-feed'] },
  // Production builds are served under /mfe/feed/ (scripts/serve.mjs),
  // both in the composed app and in this MFE's standalone run.
  output: { assetPrefix: isProd ? '/mfe/feed/' : undefined },
  html: { title: 'Funglr feed (standalone)', outputStructure: 'flat' },
  plugins: [
    appTools({ bundler: 'experimental-rspack' }),
    moduleFederationPlugin(),
  ],
});
