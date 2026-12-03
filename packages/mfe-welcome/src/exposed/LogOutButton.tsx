import { useNavigate } from '@modern-js/runtime/router';
import { endSession } from '@funglr/contract';

export default function LogOutButton() {
  const navigate = useNavigate();
  const logOut = () => {
    // Navigate first, end the session in the same tick: the guard reads the
    // session on arrival, so this lands on /home and never on /login.
    navigate('/home');
    endSession();
  };
  return (
    <button type="button" onClick={logOut}>
      Log Out
    </button>
  );
}
