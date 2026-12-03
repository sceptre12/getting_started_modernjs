import { appTools, defineConfig } from '@modern-js/app-tools';
import { moduleFederationPlugin } from '@module-federation/modern-js';
import { PORTS } from '../../scripts/ports.mjs';

const isProd = process.env.NODE_ENV === 'production';

// https://modernjs.dev/en/configure/app/usage
export default defineConfig({
  runtime: { router: true },
  dev: { port: PORTS.dev['mfe-comments'] },
  // Production builds are served under /mfe/comments/ (scripts/serve.mjs),
  // both in the composed app and in this MFE's standalone run.
  // `modern dev` writes to dist-dev/ so it never overwrites the production
  // build in dist/ that scripts/serve.mjs serves (decision D25).
  output: {
    assetPrefix: isProd ? '/mfe/comments/' : undefined,
    distPath: { root: isProd ? 'dist' : 'dist-dev' },
  },
  html: { title: 'Funglr comments (standalone)', outputStructure: 'flat' },
  plugins: [
    appTools({ bundler: 'experimental-rspack' }),
    moduleFederationPlugin(),
  ],
});
