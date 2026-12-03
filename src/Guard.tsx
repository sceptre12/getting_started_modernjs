import { useState } from 'react';
import type { ReactNode } from 'react';
import { Navigate } from '@modern-js/runtime/router';
import { getSessionUserId } from '@funglr/shared';
import type { Access } from './routeTable';
import { isLogOutInProgress } from './logOut';
import { DASHBOARD_PATH, HOME_PATH, LOGIN_PATH } from './routeTable';
import { useSessionUserId } from './useSession';

/** Where a visitor with this session state is sent for a route of this access, or null to let them in. */
export function guardTarget(access: Access, userId: string | null) {
  if (access === 'logged-in' && userId === null) {
    return LOGIN_PATH;
  }
  if (access === 'logged-out' && userId !== null) {
    return DASHBOARD_PATH;
  }
  return null;
}

/**
 * Logged-in routes follow the session (a log out elsewhere sends the visitor to /login); a Log Out started by
 * the shell's own nav sends the visitor to /home.
 */
function LoggedInGuard({ children }: { children: ReactNode }) {
  const userId = useSessionUserId();
  const guarded = guardTarget('logged-in', userId);
  const target = guarded && isLogOutInProgress() ? HOME_PATH : guarded;
  return target ? <Navigate to={target} replace /> : <>{children}</>;
}

/**
 * Logged-out routes (signup, login) check the session once, on route entry. A `funglr:session` event while the
 * page is mounted never redirects: the entry remote navigates to /user/<id> itself after it sets the session.
 */
function LoggedOutGuard({ children }: { children: ReactNode }) {
  const [target] = useState(() =>
    guardTarget('logged-out', getSessionUserId()),
  );
  return target ? <Navigate to={target} replace /> : <>{children}</>;
}

export function Guard({
  access,
  children,
}: {
  access: Access;
  children: ReactNode;
}) {
  if (access === 'logged-in') {
    return <LoggedInGuard>{children}</LoggedInGuard>;
  }
  if (access === 'logged-out') {
    return <LoggedOutGuard>{children}</LoggedOutGuard>;
  }
  return <>{children}</>;
}
