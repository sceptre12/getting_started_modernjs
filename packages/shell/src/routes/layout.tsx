import { lazy } from 'react';
import { Link, Navigate, Outlet, useLocation } from '@modern-js/runtime/router';
import { RemoteBoundary, useSession } from '@funglr/contract';
import { guardTarget } from '../guard';
import { useArrivalSession } from '../useArrivalSession';

const LogOutButton = lazy(() => import('funglr_welcome/LogOutButton'));

export default function Layout() {
  const location = useLocation();
  const session = useSession();
  const arrivalSession = useArrivalSession(location.key);
  const target = guardTarget(location.pathname, arrivalSession);

  return (
    <>
      <header>
        <nav aria-label="Main">
          <Link to="/home">Funglr</Link>{' '}
          {session ? (
            <>
              <Link to={`/user/${session.userId}`}>Profile page</Link>{' '}
              <Link to="/dashboard">User Dashboard</Link>{' '}
              <Link to="/people">People</Link>{' '}
              <RemoteBoundary>
                <LogOutButton />
              </RemoteBoundary>
            </>
          ) : (
            <>
              <Link to="/home">Home</Link> <Link to="/about">About</Link>{' '}
              <Link to="/contact">Contact</Link>{' '}
              <Link to="/signup">SignUp</Link> <Link to="/login">Login</Link>
            </>
          )}
        </nav>
      </header>
      <main>{target ? <Navigate to={target} replace /> : <Outlet />}</main>
      {session ? null : <footer>© Copyright 2058, Funglr Corporation</footer>}
    </>
  );
}
