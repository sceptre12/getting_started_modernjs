import { appTools, defineConfig } from '@modern-js/app-tools';
import { ModuleFederationPlugin } from '@module-federation/enhanced/rspack';

// Port bases (contracts/ports.md PT-1). Remote URLs and assetPrefix are
// resolved at BUILD time from these (contracts/toolchain.md TC-11).
const devBase = Number(process.env.FUNGLR_DEV_PORT_BASE) || 41080;
const serveBase = Number(process.env.FUNGLR_SERVE_PORT_BASE) || 41090;
const OFFSET = 3;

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
    port: devBase + OFFSET,
  },
  server: {
    port: serveBase + OFFSET,
  },
  output: {
    assetPrefix: `http://localhost:${serveBase + OFFSET}/`,
    disableTsChecker: true,
  },
  plugins: [
    appTools({
      bundler: 'experimental-rspack',
    }),
  ],
  tools: {
    rspack: (config, { appendPlugins }) => {
      // Runtime inside the entry chunks: a separate runtime chunk is inlined in
      // this remote's HTML, so the host's script load of remoteEntry.js never runs.
      config.optimization = { ...config.optimization, runtimeChunk: false };
      appendPlugins([
        new ModuleFederationPlugin({
          name: 'mfe_post',
          filename: 'static/remoteEntry.js',
          exposes: {
            './App': './src/App.tsx',
            './PostCard': './src/PostCard.tsx',
          },
          remotes: {
            mfe_comments: remoteUrl('mfe_comments', 4),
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
