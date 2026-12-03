import { useEffect, useState } from 'react';
import { getSessionUserId, onSession } from '@funglr/shared';

/** The signed-in user id, kept current when the session changes. */
export function useSessionUserId(): string | null {
  const [userId, setUserId] = useState<string | null>(getSessionUserId());
  useEffect(() => {
    setUserId(getSessionUserId());
    return onSession(() => setUserId(getSessionUserId()));
  }, []);
  return userId;
}
