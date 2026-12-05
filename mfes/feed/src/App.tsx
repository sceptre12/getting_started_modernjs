import { listFeed, useLiveQuery, useSession } from '@funglr/shared';
import type { FeedItem, StoreName } from '@funglr/shared';

import ComposeBarRemote from './ComposeBarRemote';
import PostCardRemote from './PostCardRemote';

export const EMPTY_FEED_TEXT =
  'Nothing here yet. Follow someone or write a post.';

const FEED_STORES: readonly StoreName[] = ['posts', 'reblogs', 'follows'];

// Serves /dashboard (routes.md RT-1): the compose bar and the follow feed.
// The list is the one `listFeed` of the shared layer (ST-11, DM-13, DM-14);
// this component neither merges nor sorts it. No <Routes> here (MF-2).
// With no session it renders nothing; the standalone page shows the demo
// text (MF-5).
export default function App() {
  const session = useSession();
  const userId = session ? session.userId : null;
  const items = useLiveQuery<FeedItem[]>(
    FEED_STORES,
    () => (userId ? listFeed(userId) : Promise.resolve([])),
    [userId],
  );

  if (!userId) {
    return null;
  }

  return (
    <section aria-label="Feed">
      <ComposeBarRemote />
      {items && items.length === 0 ? <p>{EMPTY_FEED_TEXT}</p> : null}
      {items && items.length > 0 ? (
        <ul>
          {items.map(item => (
            <li key={item.id}>
              <PostCardRemote
                postId={item.postId}
                rebloggedByUserId={
                  item.kind === 'reblog' ? item.rebloggerId : undefined
                }
              />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
