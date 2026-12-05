// The host consumes the six `./App` modules (contracts/mfe-interface.md MF-6).
// With `dts` off (TC-10) each needs a declaration.
declare module 'mfe_auth/App' {
  import type { ComponentType } from 'react';

  const App: ComponentType;
  export default App;
}

declare module 'mfe_compose/App' {
  import type { ComponentType } from 'react';

  const App: ComponentType;
  export default App;
}

declare module 'mfe_post/App' {
  import type { ComponentType } from 'react';

  const App: ComponentType;
  export default App;
}

declare module 'mfe_comments/App' {
  import type { ComponentType } from 'react';

  const App: ComponentType;
  export default App;
}

declare module 'mfe_profile/App' {
  import type { ComponentType } from 'react';

  const App: ComponentType;
  export default App;
}

declare module 'mfe_feed/App' {
  import type { ComponentType } from 'react';

  const App: ComponentType;
  export default App;
}
