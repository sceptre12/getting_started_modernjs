import { useEffect } from 'react';
import { useLiveQuery, useSession } from '@funglr/shared';

import Comments from './Comments';
import { DEMO_POST_TITLE, ensureDemoPost, findDemoPost } from './demoPost';

// Standalone demo section (MF-5): the comments MFE has no route of its own,
// so this shows one demo post with its comment section. It reads no router
// state and nests no <Routes> (MF-2).
export default function App() {
  const session = useSession();
  const viewerId = session ? session.userId : null;
  const demo = useLiveQuery(['posts'], findDemoPost);

  useEffect(() => {
    if (viewerId !== null && demo === null) {
      ensureDemoPost(viewerId).catch(() => undefined);
    }
  }, [viewerId, demo]);

  if (viewerId === null) {
    return <p>Start a demo session from the index page</p>;
  }
  if (!demo) {
    return null;
  }
  return (
    <section aria-label="comments MFE">
      <h2>{DEMO_POST_TITLE}</h2>
      <Comments postId={demo.id} />
    </section>
  );
}
