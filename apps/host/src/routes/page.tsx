import { Suspense, lazy } from 'react';

// Stub: loads one remote (`mfe_auth/App`) at runtime from that remote's own
// origin and port (contracts/toolchain.md TC-11). The route table, guard and
// error handling belong to the host-shell unit.
const AuthApp = lazy(() => import('mfe_auth/App'));

export default function Page() {
  return (
    <main>
      <h1>Funglr host</h1>
      <Suspense fallback={<p>Loading remote</p>}>
        <AuthApp />
      </Suspense>
    </main>
  );
}
