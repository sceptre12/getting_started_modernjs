// The auth guard (behaviour 6). It matches the exact route patterns of the
// route table (not prefixes), so a path like /compose/xyz is unknown and is
// left to the catch-all route ($.tsx -> /home).
import { matchPath } from '@modern-js/runtime/router';
import type { Session } from '@funglr/contract';

export const PUBLIC_ROUTES = ['/home', '/about', '/contact'];
export const LOGGED_IN_ROUTES = [
  '/dashboard',
  '/compose/text',
  '/compose/image',
  '/compose/audio',
  '/user/:userId',
  '/people',
  '/post/:postId',
];
export const LOGGED_OUT_ROUTES = ['/login', '/signup'];

export type RouteAccess = 'public' | 'logged-in' | 'logged-out' | 'unknown';

const matches = (patterns: string[], pathname: string) =>
  patterns.some(pattern => matchPath({ path: pattern, end: true }, pathname));

export function routeAccess(pathname: string): RouteAccess {
  if (matches(LOGGED_IN_ROUTES, pathname)) {
    return 'logged-in';
  }
  if (matches(LOGGED_OUT_ROUTES, pathname)) {
    return 'logged-out';
  }
  if (matches(PUBLIC_ROUTES, pathname)) {
    return 'public';
  }
  return 'unknown';
}

/** Where the guard sends a visitor arriving at `pathname`, or null to stay. */
export function guardTarget(
  pathname: string,
  session: Session | null,
): string | null {
  const access = routeAccess(pathname);
  if (access === 'logged-in' && !session) {
    return '/login';
  }
  if (access === 'logged-out' && session) {
    return '/dashboard';
  }
  return null;
}
