import { useEffect } from 'react';
import { Link, useNavigate } from '@modern-js/runtime/router';
import { clearSession } from '@funglr/shared';
import { finishLogOut, startLogOut } from './logOut';
import { HOME_PATH } from './routeTable';
import { useSessionUserId } from './useSession';

export function Nav() {
  const userId = useSessionUserId();
  const navigate = useNavigate();
  // Once the shell shows the cleared session, a Log Out is over (see logOut.ts).
  useEffect(() => {
    if (userId === null) {
      finishLogOut();
    }
  }, [userId]);
  const logOut = () => {
    // Mark the Log Out first: whichever of the session update and the route change commits first, the guard
    // and this navigation both end on /home.
    startLogOut();
    clearSession();
    navigate(HOME_PATH, { replace: true });
  };
  return (
    <nav>
      <Link to={HOME_PATH}>Funglr</Link>
      {userId === null ? (
        <>
          <Link to="/home">Home</Link>
          <Link to="/about">About</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/signup">SignUp</Link>
          <Link to="/login">Login</Link>
        </>
      ) : (
        <>
          <Link to={`/user/${encodeURIComponent(userId)}`}>Profile page</Link>
          <Link to="/dashboard">User Dashboard</Link>
          <Link to="/people">People</Link>
          <button type="button" onClick={logOut}>
            Log Out
          </button>
        </>
      )}
    </nav>
  );
}
