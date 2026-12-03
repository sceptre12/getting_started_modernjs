import { useEffect, useState } from 'react';
import { getSessionUserId, onSession } from '@funglr/shared';

/** The signed-in user id (null when logged out); follows session events of this tab and of other tabs. */
export function useSessionUserId(): string | null {
  const [userId, setUserId] = useState<string | null>(getSessionUserId);
  useEffect(() => {
    setUserId(getSessionUserId());
    return onSession(detail => setUserId(detail.userId));
  }, []);
  return userId;
}
