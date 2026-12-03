import { useRef } from 'react';
import { getSession, type Session } from '@funglr/contract';

/**
 * The session as it was when the current location was arrived at (keyed on
 * `location.key`). The guard decides on arrival only: a session that starts
 * or ends while the user stays on a page never redirects by itself, so
 * "startSession + navigate" (signup, login) and "navigate + endSession"
 * (Log Out) land where they navigate to, with no redirect race.
 */
export function useArrivalSession(locationKey: string): Session | null {
  const ref = useRef<{ key: string; session: Session | null } | null>(null);
  if (!ref.current || ref.current.key !== locationKey) {
    ref.current = { key: locationKey, session: getSession() };
  }
  return ref.current.session;
}
