import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from '@modern-js/runtime/router';
import { createUser, setSession } from '@funglr/shared';
import { Field } from '../components/Field';
import { isSignupValid } from '../validation';

export default function Signup() {
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const valid = isSignupValid({ firstName, lastName, email, password });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || busy) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      // The repository hashes the password (SHA-256, lowercase hex) before it is stored.
      const result = await createUser({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
      });
      if (result === 'EMAIL_IN_USE') {
        setError('That email address is already registered.');
        return;
      }
      setSession(result.id);
      navigate(`/user/${result.id}`, { replace: true });
    } catch {
      setError('Sign up failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section data-remote="mfe_entry/Signup">
      <h1>Sign Up</h1>
      <form onSubmit={onSubmit}>
        <Field
          id="firstName"
          label="First Name"
          value={firstName}
          autoComplete="given-name"
          onChange={setFirstName}
        />
        <Field
          id="lastName"
          label="Last Name"
          value={lastName}
          autoComplete="family-name"
          onChange={setLastName}
        />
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
          autoComplete="new-password"
          onChange={setPassword}
        />
        {error !== '' && <p role="alert">{error}</p>}
        <button type="submit" disabled={!valid || busy}>
          Submit
        </button>
      </form>
    </section>
  );
}
