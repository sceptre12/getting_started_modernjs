import App from '../App';

// Standalone index page (contracts/mfe-interface.md MF-5). The click handler
// is a no-op stub; the unit owning this MFE wires it to seedDemoUser().
export default function Page() {
  return (
    <main>
      <h1>Comments MFE standalone</h1>
      <p>Standalone demo post with its comment section</p>
      <button type="button" onClick={() => undefined}>
        Start demo session
      </button>
      <App />
    </main>
  );
}
