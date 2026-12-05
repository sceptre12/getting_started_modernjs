import { seedDemoUser } from '@funglr/shared';

// Standalone index page (contracts/mfe-interface.md MF-5).
export default function Page() {
  return (
    <main>
      <h1>Post MFE standalone</h1>
      <p>Paths: /post/:postId</p>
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
