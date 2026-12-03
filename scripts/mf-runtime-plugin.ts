import type { ModuleFederationRuntimePlugin } from '@module-federation/enhanced/runtime';
import { offsetOf } from './remotes.mjs';

/**
 * Resolves every remote entry URL at runtime from the port the page was served on
 * (contracts/workspace-and-ports.md: shell = FUNGLR_PORT_BASE, remotes = base+1..base+6),
 * so no build output holds a literal port.
 */
export default function funglrRemoteUrls(): ModuleFederationRuntimePlugin {
  return {
    name: 'funglr-remote-urls',
    beforeInit(args) {
      const own = offsetOf(args.userOptions.name);
      const base = Number(window.location.port) - Math.max(own, 0);
      const { protocol, hostname } = window.location;
      args.userOptions.remotes = args.userOptions.remotes.map(remote => {
        const offset = offsetOf(remote.name);
        if (offset < 0 || !('entry' in remote)) {
          return remote;
        }
        return {
          ...remote,
          entry: `${protocol}//${hostname}:${base + offset}/mf-manifest.json`,
        };
      });
      return args;
    },
  };
}
