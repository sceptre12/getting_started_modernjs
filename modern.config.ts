import {
  modernConfig,
  remoteEntry,
  sharedLibraries,
} from './scripts/federation';

// The shell registers all six remotes; react, react-dom, the router and @funglr/shared are singletons.
// Remote entry URLs are resolved at runtime from FUNGLR_PORT_BASE (scripts/mf-runtime-plugin.ts).
export default modernConfig({
  name: 'shell',
  federation: {
    remotes: {
      mfe_entry: remoteEntry('mfe_entry'),
      mfe_compose: remoteEntry('mfe_compose'),
      mfe_posts: remoteEntry('mfe_posts'),
      mfe_engage: remoteEntry('mfe_engage'),
      mfe_profiles: remoteEntry('mfe_profiles'),
      mfe_feed: remoteEntry('mfe_feed'),
    },
    shared: sharedLibraries({ singleton: true, requiredVersion: false }),
  },
});
