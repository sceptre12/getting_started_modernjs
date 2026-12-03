import { lazy } from 'react';
import {
  RemoteBoundary,
  useLiveQuery,
  useSession,
  type TimelineItem,
} from '@funglr/contract';
import { loadFeed } from '../lib/feed';

const ComposeBar = lazy(() => import('funglr_compose/ComposeBar'));
const PostList = lazy(() => import('funglr_posts/PostList'));

export const EMPTY_FEED_TEXT =
  'Your feed is empty. Follow people or write a post.';

function FeedItems({ items }: { items: TimelineItem[] | undefined }) {
  if (items === undefined) {
    return null;
  }
  if (items.length === 0) {
    return <p>{EMPTY_FEED_TEXT}</p>;
  }
  return (
    <RemoteBoundary>
      <PostList items={items} emptyText={EMPTY_FEED_TEXT} />
    </RemoteBoundary>
  );
}

// Behaviours 33 and 35: the compose bar, then the follow feed. The feed is a
// live query over follows, posts, reblogs and users, so every change made
// anywhere shows at once.
export default function DashboardPage() {
  const session = useSession();
  const userId = session?.userId;
  const items = useLiveQuery(
    ['follows', 'posts', 'reblogs', 'users'],
    () => (userId ? loadFeed(userId) : Promise.resolve([])),
    [userId],
  );

  if (!userId) {
    return <p>Sign in required</p>;
  }
  return (
    <>
      <RemoteBoundary>
        <ComposeBar />
      </RemoteBoundary>
      <section aria-label="Feed">
        <FeedItems items={items} />
      </section>
    </>
  );
}
