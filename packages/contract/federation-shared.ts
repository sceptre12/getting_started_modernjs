// The one `shared` block of every federation config (shell and all 6 MFEs).
// React, ReactDOM and the router are singletons: one React and one router
// for the whole composed page (architecture section 1 and 2).
export const shared = {
  react: { singleton: true },
  'react-dom': { singleton: true },
  '@modern-js/runtime/router': { singleton: true },
};
