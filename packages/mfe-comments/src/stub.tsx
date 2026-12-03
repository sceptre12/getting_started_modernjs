import { Link, useLocation } from '@modern-js/runtime/router';

// Placeholder used by the foundation's stub modules; the comments unit
// replaces every stub with the real module.
export function Stub({ name, detail }: { name: string; detail?: string }) {
  const location = useLocation();
  return (
    <section aria-label={`${name} stub`}>
      <h2>{name} (stub)</h2>
      {detail ? <p>{detail}</p> : null}
      <p>stub at {location.pathname}</p>
      <Link to="/home">{name} stub link to /home</Link>
    </section>
  );
}
