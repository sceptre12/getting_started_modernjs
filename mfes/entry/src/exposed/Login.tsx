import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from '@modern-js/runtime/router';
import { setSession, verifyLogin } from '@funglr/shared';
import { Field } from '../components/Field';
import { isLoginValid } from '../validation';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const valid = isLoginValid({ email, password });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || busy) {
      return;
    }
    setBusy(true);
    setFailed(false);
    try {
      const user = await verifyLogin(email.trim(), password);
      if (user === null) {
        setFailed(true);
        return;
      }
      setSession(user.id);
      navigate(`/user/${user.id}`, { replace: true });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section data-remote="mfe_entry/Login">
      <h1>Login</h1>
      <form onSubmit={onSubmit}>
        <Field
          id="email"
          label="Email address"
          type="email"
          value={email}
          autoComplete="email"
          onChange={setEmail}
        />
        <Field
          id="password"
          label="Password"
          type="password"
          value={password}
          autoComplete="current-password"
          onChange={setPassword}
        />
        {failed && <p role="alert">LOGIN FAILED</p>}
        <button type="submit" disabled={!valid || busy}>
          Submit
        </button>
      </form>
    </section>
  );
}
