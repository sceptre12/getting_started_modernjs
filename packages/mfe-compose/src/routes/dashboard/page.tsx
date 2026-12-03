import ComposeBar from '../../exposed/ComposeBar';

// Standalone only: where Submit and Cancel return to when this MFE runs alone.
// In the composed app /dashboard belongs to the feed MFE, which mounts ComposeBar.
export default function StandaloneDashboardRoute() {
  return (
    <section>
      <h1>Dashboard (standalone compose)</h1>
      <ComposeBar />
    </section>
  );
}
