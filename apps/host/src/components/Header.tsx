import { Link, useNavigate } from '@modern-js/runtime/router';
import { clearSession } from '@funglr/shared';
import type { AuthState } from '../auth';
import { HOME_PATH } from '../route-table';

export function Header({ auth }: { auth: AuthState }) {
  const navigate = useNavigate();

  const logOut = () => {
    clearSession();
    navigate(HOME_PATH);
  };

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
