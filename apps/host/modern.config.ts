import { appTools, defineConfig } from '@modern-js/app-tools';
import { ModuleFederationPlugin } from '@module-federation/enhanced/rspack';

// Port bases (contracts/ports.md PT-1). Remote URLs and assetPrefix are
// resolved at BUILD time from these, never from location, storage or user
// input (contracts/toolchain.md TC-11).
const devBase = Number(process.env.FUNGLR_DEV_PORT_BASE) || 41080;
const serveBase = Number(process.env.FUNGLR_SERVE_PORT_BASE) || 41090;

const remoteUrl = (name: string, offset: number) =>
  `${name}@http://localhost:${serveBase + offset}/static/remoteEntry.js`;

// https://modernjs.dev/en/configure/app/usage
export default defineConfig({
  runtime: {
    router: true,
  },
  // Async entry: Modern.js emits a bootstrap import() boundary so the Module
  // Federation share scope is initialised before shared singletons are used.
  source: {
    enableAsyncEntry: true,
  },
  dev: {
    port: devBase,
  },
  server: {
    port: serveBase,
  },
  output: {
    assetPrefix: '/',
    disableTsChecker: true,
  },
  plugins: [
    appTools({
      bundler: 'experimental-rspack',
    }),
  ],
  tools: {
    rspack: (_config, { appendPlugins }) => {
      appendPlugins([
        new ModuleFederationPlugin({
          // Share-scope tie-break (@module-federation/runtime-core
          // initializeSharing): among same-version, unloaded, non-eager
          // providers the one whose name sorts highest wins. The host must own
          // react, react-dom and @modern-js/runtime/router (the router plugin
          // reads the host's own route store), so this name must sort after
          // every remote name. scripts/build-output.test.ts checks it.
          name: 'shell',
          remotes: {
            mfe_auth: remoteUrl('mfe_auth', 1),
            mfe_compose: remoteUrl('mfe_compose', 2),
            mfe_post: remoteUrl('mfe_post', 3),
            mfe_comments: remoteUrl('mfe_comments', 4),
            mfe_profile: remoteUrl('mfe_profile', 5),
            mfe_feed: remoteUrl('mfe_feed', 6),
          },
          shared: {
            react: { singleton: true },
            'react-dom': { singleton: true },
            '@modern-js/runtime/router': { singleton: true },
          },
          dts: false,
        }),
      ]);
    },
  },
});
