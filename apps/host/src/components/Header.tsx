import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from '@modern-js/runtime/router';
import { clearSession } from '@funglr/shared';
import type { AuthState } from '../auth';
import { HOME_PATH } from '../route-table';

export function Header({ auth }: { auth: AuthState }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [loggingOutFrom, setLoggingOutFrom] = useState<string | null>(null);

  // Navigate to /home first and clear the session only once /home is the
  // committed location. The data router completes navigate() asynchronously, so
  // clearing the session in the click handler would render a protected route
  // as logged out and the guard would redirect to /login over the pending /home.
  const logOut = () => {
    setLoggingOutFrom(pathname);
    navigate(HOME_PATH);
  };

  // The flag only lives while the Log Out navigation is pending: any other
  // location than the one it started from or /home means it was superseded.
  useEffect(() => {
    if (loggingOutFrom === null) {
      return undefined;
    }
    if (pathname === HOME_PATH) {
      setLoggingOutFrom(null);
      clearSession();
    } else if (pathname !== loggingOutFrom) {
      setLoggingOutFrom(null);
    }
    return undefined;
  }, [loggingOutFrom, pathname]);

  return (
    <header>
      <nav aria-label="Primary">
        <Link to="/home">Funglr</Link>
        {auth.status === 'out' && (
          <>
            <Link to="/home">Home</Link>
            <Link to="/about">About</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/signup">SignUp</Link>
            <Link to="/login">Login</Link>
          </>
        )}
        {auth.status === 'in' && (
          <>
            <Link to={`/user/${auth.userId}`}>Profile page</Link>
            <Link to="/dashboard">User Dashboard</Link>
            <Link to="/people">People</Link>
            <button type="button" onClick={logOut}>
              Log Out
            </button>
          </>
        )}
      </nav>
    </header>
  );
}
