import { Link, Outlet } from '@modern-js/runtime/router';

export default function Layout() {
  return (
    <div>
      <header>
        <Link to="/">Funglr shell</Link>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
