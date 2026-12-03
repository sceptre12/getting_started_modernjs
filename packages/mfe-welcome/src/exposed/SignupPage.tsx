import { useState, type FormEvent } from 'react';
import { useNavigate } from '@modern-js/runtime/router';
import { startSession } from '@funglr/contract';
import { createUser, isSignupValid } from '../auth';
import { Field } from '../components/Field';

export const DUPLICATE_EMAIL_MESSAGE =
  'An account with this email address already exists.';

export default function SignupPage() {
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fields = { firstName, lastName, email, password };
  const valid = isSignupValid(fields);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!valid || busy) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await createUser(fields);
      if (result.ok) {
        // Same tick: the shell's guard decides on arrival only, so this
        // lands on the profile and never bounces through /dashboard.
        startSession(result.user.id);
        navigate(`/user/${result.user.id}`, { replace: true });
      } else {
        setError(DUPLICATE_EMAIL_MESSAGE);
        setBusy(false);
      }
    } catch {
      setError('Sign up failed. Please try again.');
      setBusy(false);
    }
  };

  return (
    <section>
      <h1>SignUp</h1>
      <form onSubmit={submit} noValidate>
        <Field
          label="First Name"
          value={firstName}
          onValue={setFirstName}
          autoComplete="given-name"
        />
        <Field
          label="Last Name"
          value={lastName}
          onValue={setLastName}
          autoComplete="family-name"
        />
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
          autoComplete="new-password"
        />
        {error ? <p role="alert">{error}</p> : null}
        <button type="submit" disabled={!valid || busy}>
          Submit
        </button>
      </form>
    </section>
  );
}
