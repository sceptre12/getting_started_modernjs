import { useSession } from '@funglr/shared';

import App from '../../App';

// Standalone page for /dashboard (contracts/mfe-interface.md MF-5). The demo
// text is local to this entry; the exposed App renders nothing without a
// session.
export default function DashboardPage() {
  const session = useSession();
  return (
    <main>
      <h1>Dashboard</h1>
      {session ? <App /> : <p>Start a demo session from the index page</p>}
    </main>
  );
}
