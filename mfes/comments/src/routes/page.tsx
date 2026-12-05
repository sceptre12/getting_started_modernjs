import { seedDemoUser } from '@funglr/shared';

import App from '../App';

// Standalone index page (contracts/mfe-interface.md MF-5): the demo-session
// button calls seedDemoUser() (storage.md ST-12).
export default function Page() {
  return (
    <main>
      <h1>Comments MFE standalone</h1>
      <p>Standalone demo post with its comment section</p>
      <button
        type="button"
        onClick={() => {
          seedDemoUser().catch(() => undefined);
        }}
      >
        Start demo session
      </button>
      <App />
    </main>
  );
}
