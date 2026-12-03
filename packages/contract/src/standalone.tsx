// Shown only in an MFE's standalone layout (never in the composed app).
import { useState } from 'react';
import { get } from './db';
import { useLiveQuery } from './react';
import { DEMO_USER_ID, seedDemo } from './seed';
import { startSession, useSession } from './session';

export function StandaloneBar() {
  const session = useSession();
  const [status, setStatus] = useState('');
  const userId = session?.userId;
  const user = useLiveQuery(
    ['users'],
    () => (userId ? get('users', userId) : Promise.resolve(undefined)),
    [userId],
  );

  const seed = async () => {
    setStatus('Seeding...');
    const seeded = await seedDemo();
    setStatus(seeded ? 'Demo data added.' : 'Demo data already present.');
  };
  const signIn = async () => {
    await seedDemo();
    startSession(DEMO_USER_ID);
    setStatus('Signed in as the demo user.');
  };

  let who = 'Not signed in';
  if (session) {
    who = user
      ? `Signed in as ${user.firstName} ${user.lastName}`
      : `Signed in as ${session.userId}`;
  }

  return (
    <aside aria-label="Standalone tools">
      <strong>Standalone MFE</strong> <span>{who}</span>{' '}
      <button type="button" onClick={seed}>
        Seed demo data
      </button>{' '}
      <button type="button" onClick={signIn}>
        Sign in as demo user
      </button>{' '}
      <span role="status">{status}</span>
    </aside>
  );
}
