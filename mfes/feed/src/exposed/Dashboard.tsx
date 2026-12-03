import ComposeBar from 'mfe_compose/ComposeBar';
import PostCard from 'mfe_posts/PostCard';
import {
  getSessionUserId,
  listFeed,
  onSession,
  useStore,
} from '@funglr/shared';
import { useEffect, useState } from 'react';

/** The logged-in user id (null when logged out); follows login and logout in every tab. */
function useSessionUserId(): string | null {
  const [userId, setUserId] = useState<string | null>(() => getSessionUserId());
  useEffect(() => {
    setUserId(getSessionUserId());
    return onSession(detail => setUserId(detail.userId));
  }, []);
  return userId;
}

/** The follow feed: own posts and reblogs, followed users' posts and reblogs, newest first. */
export default function Dashboard() {
  const userId = useSessionUserId();
  const items = useStore(
    ['posts', 'reblogs', 'follows'],
    () => (userId ? listFeed(userId) : Promise.resolve([])),
    [userId],
  );

  return (
    <section data-remote="mfe_feed/Dashboard">
      <ComposeBar />
      {items !== undefined && items.length === 0 ? (
        <p>Nothing here yet. Follow people or write a post.</p>
      ) : null}
      {(items ?? []).map(item => (
        <PostCard
          key={`${item.post.id}:${item.rebloggedBy ?? ''}`}
          postId={item.post.id}
          rebloggedBy={item.rebloggedBy}
        />
      ))}
    </section>
  );
}
