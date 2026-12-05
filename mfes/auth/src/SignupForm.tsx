import { DuplicateEmailError, createUser, setSession } from '@funglr/shared';
import { useNavigate } from '@modern-js/runtime/router';
import { useState } from 'react';
import type { FormEvent } from 'react';

import TextField from './TextField';
import { isSignupValid } from './validation';

export default function SignupForm() {
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const valid = isSignupValid({ firstName, lastName, email, password });

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!valid || busy) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      const user = await createUser({ firstName, lastName, email, password });
      setSession(user.id);
      navigate(`/user/${user.id}`);
    } catch (caught) {
      setBusy(false);
      setError(
        caught instanceof DuplicateEmailError
          ? caught.message
          : 'Sign up failed',
      );
    }
  }

  return (
    <form aria-label="Sign up" onSubmit={onSubmit}>
      <h1>Sign up</h1>
      <TextField label="First Name" value={firstName} onChange={setFirstName} />
      <TextField label="Last Name" value={lastName} onChange={setLastName} />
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
      {error ? <p role="alert">{error}</p> : null}
      <button type="submit" disabled={!valid || busy}>
        Submit
      </button>
    </form>
  );
}
