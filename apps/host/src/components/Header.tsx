import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from '@modern-js/runtime/router';
import { clearSession } from '@funglr/shared';
import type { AuthState } from '../auth';
import { HOME_PATH } from '../route-table';

export function Header({ auth }: { auth: AuthState }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [loggingOut, setLoggingOut] = useState(false);

  // Navigate to /home first and clear the session only once /home is the
  // committed location. The data router completes navigate() asynchronously, so
  // clearing the session in the click handler would render a protected route
  // as logged out and the guard would redirect to /login over the pending /home.
  const logOut = () => {
    setLoggingOut(true);
    navigate(HOME_PATH);
  };

  useEffect(() => {
    if (loggingOut && pathname === HOME_PATH) {
      setLoggingOut(false);
      clearSession();
    }
  }, [loggingOut, pathname]);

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
