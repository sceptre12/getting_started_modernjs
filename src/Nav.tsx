import { Link, useNavigate } from '@modern-js/runtime/router';
import { clearSession } from '@funglr/shared';
import { HOME_PATH } from './routeTable';
import { useSessionUserId } from './useSession';

export function Nav() {
  const userId = useSessionUserId();
  const navigate = useNavigate();
  const logOut = () => {
    navigate(HOME_PATH);
    clearSession();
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
          <Link to={`/user/${userId}`}>Profile page</Link>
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
