import { seedDemoUser } from '@funglr/shared';

// Standalone index page (contracts/mfe-interface.md MF-5): the paths this MFE
// serves and the dev-seed action that starts a demo session (ST-12).
export default function Page() {
  return (
    <main>
      <h1>Profile MFE standalone</h1>
      <p>Paths: /user/:userId, /people</p>
      <ul>
        <li>
          <a href="/people">/people</a>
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
