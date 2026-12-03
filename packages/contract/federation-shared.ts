// REFERENCE COPY of the `shared` block of every federation config.
// React, ReactDOM and the router are singletons: one React and one router
// for the whole composed page (architecture sections 1 and 2).
//
// A module-federation.config.ts cannot import this file (the config loader
// leaves the workspace package external and Node cannot load its .ts; D26),
// so the 7 configs (shell and the 6 MFEs) each inline an equal copy, and
// tests/federation-shared.test.ts holds all 7 equal to this one. All 8
// copies must change together.
export const shared = {
  react: { singleton: true },
  'react-dom': { singleton: true },
  '@modern-js/runtime/router': { singleton: true },
};
