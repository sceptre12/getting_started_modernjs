import { useState, type FormEvent } from 'react';
import { useNavigate } from '@modern-js/runtime/router';
import { startSession } from '@funglr/contract';
import { authenticate, isLoginValid } from '../auth';
import { Field } from '../components/Field';

export const LOGIN_FAILED_TEXT = 'LOGIN FAILED';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const valid = isLoginValid({ email, password });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!valid || busy) {
      return;
    }
    setBusy(true);
    setFailed(false);
    try {
      const user = await authenticate({ email, password });
      if (user) {
        // Same tick: lands on the own profile, no /dashboard hop (see SignupPage).
        startSession(user.id);
        navigate(`/user/${user.id}`, { replace: true });
        return;
      }
    } catch {
      // Treated as a failed login below.
    }
    setFailed(true);
    setBusy(false);
  };

  return (
    <section>
      <h1>Login</h1>
      <form onSubmit={submit} noValidate>
        <Field
          label="Email address"
          type="email"
          value={email}
          onValue={setEmail}
          autoComplete="email"
        />
        <Field
          label="Password"
          type="password"
          value={password}
          onValue={setPassword}
          autoComplete="current-password"
        />
        {failed ? <p role="alert">{LOGIN_FAILED_TEXT}</p> : null}
        <button type="submit" disabled={!valid || busy}>
          Submit
        </button>
      </form>
    </section>
  );
}
