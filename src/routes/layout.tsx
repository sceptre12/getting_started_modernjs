import { Outlet } from '@modern-js/runtime/router';
import { Footer } from '../Footer';
import { Nav } from '../Nav';

export default function Layout() {
  return (
    <div>
      <header>
        <Nav />
      </header>
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
