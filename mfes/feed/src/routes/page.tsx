import { seedDemoUser } from '@funglr/shared';

// Standalone index page (contracts/mfe-interface.md MF-5): links to the MFE
// path and the dev-seed action that starts a demo session (ST-12).
export default function Page() {
  return (
    <main>
      <h1>Feed MFE standalone</h1>
      <ul>
        <li>
          <a href="/dashboard">/dashboard</a>
        </li>
      </ul>
      <button
        type="button"
        onClick={() => {
          seedDemoUser().catch(() => undefined);
        }}
      >
        Start demo session
      </button>
    </main>
  );
}
