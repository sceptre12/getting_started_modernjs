import { seedDemoUser } from '@funglr/shared';

import { COMPOSE_PATHS } from '../paths';

// Standalone index page (contracts/mfe-interface.md MF-5): links to the MFE
// paths and the dev-seed action that starts a demo session (ST-12).
export default function Page() {
  return (
    <main>
      <h1>Compose MFE standalone</h1>
      <ul>
        {Object.values(COMPOSE_PATHS).map(path => (
          <li key={path}>
            <a href={path}>{path}</a>
          </li>
        ))}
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
