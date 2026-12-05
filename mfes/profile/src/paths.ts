// Paths this MFE serves (contracts/routes.md). The remote never nests
// <Routes> (MF-2): it reads the location and the route params.
export const PEOPLE_PATH = '/people';

const USER_PATH = /^\/user\/([^/]+)\/?$/;

export function userPath(userId: string): string {
  return `/user/${encodeURIComponent(userId)}`;
}

export function userIdForPath(pathname: string): string | undefined {
  const match = USER_PATH.exec(pathname);
  if (!match) {
    return undefined;
  }
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function isPeoplePath(pathname: string): boolean {
  return pathname === PEOPLE_PATH || pathname === `${PEOPLE_PATH}/`;
}
