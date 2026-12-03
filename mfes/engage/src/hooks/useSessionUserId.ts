import { getSessionUserId, onSession } from '@funglr/shared';
import { useEffect, useState } from 'react';

/** The logged-in user id (null when logged out); follows login and logout in every tab. */
export function useSessionUserId(): string | null {
  const [userId, setUserId] = useState<string | null>(() => getSessionUserId());
  useEffect(() => {
    setUserId(getSessionUserId());
    return onSession(detail => setUserId(detail.userId));
  }, []);
  return userId;
}
