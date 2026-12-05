import App from '../App';

// Standalone index page (contracts/mfe-interface.md MF-5). The click handler
// is a no-op stub; the unit owning this MFE wires it to seedDemoUser().
export default function Page() {
  return (
    <main>
      <h1>Compose MFE standalone</h1>
      <p>Paths: /compose/text, /compose/image, /compose/audio</p>
      <button type="button" onClick={() => undefined}>
        Start demo session
      </button>
      <App />
    </main>
  );
}
