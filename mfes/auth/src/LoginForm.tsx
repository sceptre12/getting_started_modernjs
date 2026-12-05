import { findUserByEmail, hashPassword, setSession } from '@funglr/shared';
import { useNavigate } from '@modern-js/runtime/router';
import { useState } from 'react';
import type { FormEvent } from 'react';

import TextField from './TextField';
import { isLoginValid } from './validation';

export default function LoginForm() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const valid = isLoginValid({ email, password });

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!valid || busy) {
      return;
    }
    setBusy(true);
    setFailed(false);
    try {
      const user = await findUserByEmail(email);
      const hash = await hashPassword(password);
      if (user && user.passwordHash === hash) {
        setSession(user.id);
        navigate(`/user/${user.id}`);
        return;
      }
    } catch {
      // any failure to verify counts as a failed login
    }
    setBusy(false);
    setFailed(true);
  }

  return (
    <form aria-label="Log in" onSubmit={onSubmit}>
      <h1>Log in</h1>
      <TextField
        label="Email address"
        type="email"
        value={email}
        onChange={setEmail}
      />
      <TextField
        label="Password"
        type="password"
        value={password}
        onChange={setPassword}
      />
      {failed ? <p role="alert">LOGIN FAILED</p> : null}
      <button type="submit" disabled={!valid || busy}>
        Submit
      </button>
    </form>
  );
}
