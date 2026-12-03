import path from 'path';
import { appTools, defineConfig } from '@modern-js/app-tools';
import { ModuleFederationPlugin } from '@module-federation/enhanced/rspack';
import { portOf } from './ports.mjs';

const ROOT = path.resolve(__dirname, '..');

/** Placeholder entry: scripts/mf-runtime-plugin.ts replaces it in the browser from the page port. */
const PLACEHOLDER_ENTRY = 'http://remote.funglr.invalid/mf-manifest.json';

export function remoteEntry(name: string) {
  return `${name}@${PLACEHOLDER_ENTRY}`;
}

/** The libraries of contracts/mfe-interfaces.md that every host and remote shares as one instance. */
export function sharedLibraries(options: {
  singleton: true;
  requiredVersion: false;
}) {
  return {
    react: options,
    'react-dom': options,
    '@modern-js/runtime/router': options,
    '@funglr/shared': options,
  };
}

type FederationOptions = {
  exposes?: Record<string, string>;
  remotes?: Record<string, string>;
  shared: ReturnType<typeof sharedLibraries>;
};

type AppOptions = {
  /** federation name: `shell` or `mfe_<name>`; its port is FUNGLR_PORT_BASE + its index */
  name: string;
  federation: FederationOptions;
  /** explicit entries (a standalone host); the shell uses file-based routes */
  entries?: Record<string, string | { entry: string; disableMount?: boolean }>;
  /** FUNGLR_STUBS=1 only: consumed remote module id -> absolute stub file */
  alias?: Record<string, string>;
};

export function modernConfig(app: AppOptions) {
  const { name, federation, entries, alias = {} } = app;
  const port = portOf(name);
  return defineConfig({
    runtime: { router: name === 'shell' },
    dev: { port, assetPrefix: true },
    server: { port },
    output: { assetPrefix: 'auto' },
    source: {
      ...(entries ? { entries, disableDefaultEntries: true } : {}),
      enableAsyncEntry: true,
      include: [path.join(ROOT, 'packages/shared')],
      alias,
    },
    tools: {
      devServer: { headers: { 'Access-Control-Allow-Origin': '*' } },
      rspack: (config, { appendPlugins }) => {
        config.output = { ...config.output, uniqueName: name };
        // remoteEntry.js is loaded alone as a classic script: it must carry its own webpack runtime
        // (a separate runtime chunk leaves it as a bare chunk push and the container global undefined).
        config.optimization = { ...config.optimization, runtimeChunk: false };
        appendPlugins([
          new ModuleFederationPlugin({
            name,
            filename: 'remoteEntry.js',
            ...federation,
            runtimePlugins: [path.join(ROOT, 'scripts/mf-runtime-plugin.ts')],
            dts: false,
          }),
        ]);
      },
    },
    plugins: [appTools({ bundler: 'experimental-rspack' })],
  });
}
