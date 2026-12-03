import type { ModuleFederationRuntimePlugin } from '@module-federation/enhanced/runtime';
import { offsetOf } from './remotes.mjs';

declare global {
  interface Window {
    __FUNGLR_PORT_BASE__?: number;
  }
}

/**
 * Resolves every remote entry URL at runtime from the port the page was served on
 * (contracts/workspace-and-ports.md: shell = FUNGLR_PORT_BASE, remotes = base+1..base+6),
 * so no build output holds a literal port.
 *
 * The base belongs to the page, not to each container. The first container to initialise
 * in a page is the page host (the shell when composed, the remote itself when standalone),
 * so its own offset is taken off the page port once and kept on `window`. A remote that is
 * loaded into that page and has remotes of its own (mfe_feed, mfe_profiles) reuses that
 * base instead of subtracting its own offset from the shell's port.
 */
export default function funglrRemoteUrls(): ModuleFederationRuntimePlugin {
  return {
    name: 'funglr-remote-urls',
    beforeInit(args) {
      const own = offsetOf(args.userOptions.name);
      const pageBase = Number(window.location.port) - Math.max(own, 0);
      window.__FUNGLR_PORT_BASE__ ??= pageBase;
      const base = window.__FUNGLR_PORT_BASE__;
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
