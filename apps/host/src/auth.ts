import { useEffect, useState } from 'react';
import { clearSession, getUser, useSession } from '@funglr/shared';

export type AuthState =
  | { status: 'checking' }
  | { status: 'out' }
  | { status: 'in'; userId: string };

// "Logged in" comes only from the session of @funglr/shared (RT-3). A session
// whose userId is not in `users` counts as logged out: the session is cleared.
// Re-evaluates through useSession, which follows funglr:session-changed.
export function useAuth(): AuthState {
  const session = useSession();
  const userId = session === null ? null : session.userId;
  const [verified, setVerified] = useState<string | null>(null);

  useEffect(() => {
    if (userId === null) {
      setVerified(null);
      return undefined;
    }
    let active = true;
    getUser(userId).then(
      user => {
        if (!active) {
          return;
        }
        if (user === undefined) {
          setVerified(null);
          clearSession();
        } else {
          setVerified(userId);
        }
      },
      () => {
        if (active) {
          setVerified(null);
        }
      },
    );
    return () => {
      active = false;
    };
  }, [userId]);

  if (userId === null) {
    return { status: 'out' };
  }
  if (verified === userId) {
    return { status: 'in', userId };
  }
  return { status: 'checking' };
}
