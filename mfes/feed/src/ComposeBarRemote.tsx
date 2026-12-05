import { lazy, Suspense } from 'react';

import RemoteBoundary from './RemoteBoundary';

// The one place that names the `mfe_compose` remote (MF-4, MF-6). Unit tests
// mock this module, which is the boundary to the compose remote.
const RemoteComposeBar = lazy(() => import('mfe_compose/ComposeBar'));

export default function ComposeBarRemote() {
  return (
    <RemoteBoundary>
      <Suspense fallback={null}>
        <RemoteComposeBar />
      </Suspense>
    </RemoteBoundary>
  );
}
