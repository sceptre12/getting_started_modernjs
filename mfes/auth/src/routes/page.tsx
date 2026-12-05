import { seedDemoUser } from '@funglr/shared';
import { Link } from '@modern-js/runtime/router';

// Standalone index page (contracts/mfe-interface.md MF-5). The demo button
// calls the one helper of @funglr/shared; this MFE never hashes for it.
export default function Page() {
  return (
    <main>
      <h1>Auth MFE standalone</h1>
      <p>
        Paths: <Link to="/signup">/signup</Link>,{' '}
        <Link to="/login">/login</Link>
      </p>
      <button
        type="button"
        onClick={async () => {
          await seedDemoUser();
        }}
      >
        Start demo session
      </button>
    </main>
  );
}
