import { useSessionUserId } from './useSession';

/** The footer shows only while logged out. */
export function Footer() {
  const userId = useSessionUserId();
  if (userId !== null) {
    return null;
  }
  return <footer>© Copyright 2058, Funglr Corporation</footer>;
}
