import { useLocation, useParams } from '@modern-js/runtime/router';
import { useSession } from '@funglr/shared';

import PeoplePage from './PeoplePage';
import ProfilePage from './ProfilePage';
import { isPeoplePath, userIdForPath } from './paths';

// Serves `/user/:userId` and `/people` (routes.md RT-1). It never nests
// <Routes> (MF-2): the id comes from the route param, with the path as a
// fallback; any other path renders nothing. The guard already ran in the host.
export default function App() {
  const params = useParams();
  const { pathname } = useLocation();
  const session = useSession();
  const userId = params.userId ?? userIdForPath(pathname);

  if (userId === undefined && !isPeoplePath(pathname)) {
    return null;
  }
  if (session === null) {
    return <p>Start a demo session from the index page</p>;
  }
  if (userId !== undefined) {
    return <ProfilePage userId={userId} viewerId={session.userId} />;
  }
  return <PeoplePage viewerId={session.userId} />;
}
