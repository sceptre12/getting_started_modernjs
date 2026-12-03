import { appTools, defineConfig } from '@modern-js/app-tools';
import { moduleFederationPlugin } from '@module-federation/modern-js';
import { PORTS } from '../../scripts/ports.mjs';

// https://modernjs.dev/en/configure/app/usage
export default defineConfig({
  runtime: { router: true },
  dev: { port: PORTS.dev.shell },
  html: { title: 'Funglr', outputStructure: 'flat' },
  plugins: [
    appTools({ bundler: 'experimental-rspack' }),
    moduleFederationPlugin(),
  ],
});
