import { Outlet } from '@modern-js/runtime/router';
import { StandaloneBar } from '@funglr/contract';

// Standalone frame only: the composed app uses the shell's layout instead.
export default function Layout() {
  return (
    <>
      <StandaloneBar />
      <main>
        <Outlet />
      </main>
    </>
  );
}
