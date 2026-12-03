import {
  buildTimeline,
  get,
  getAll,
  getAllByIndex,
  type Follow,
  type Post,
  type Reblog,
  type TimelineItem,
  type User,
} from '@funglr/contract';

/** Everything the feed rule reads, already loaded. */
export interface FeedData {
  /** The signed-in user. */
  userId: string;
  follows: Follow[];
  posts: Post[];
  reblogs: Reblog[];
  users: User[];
}

/** Who the feed is about: the user and everyone the user follows. */
export function feedAuthorIds(userId: string, follows: Follow[]): string[] {
  const ids = new Set<string>([userId]);
  for (const follow of follows) {
    if (follow.followerId === userId) {
      ids.add(follow.followeeId);
    }
  }
  return [...ids];
}

/**
 * The feed rule (behaviour 33): own posts, own reblogs, and the posts and
 * reblogs of followed users, newest first. A reblog is its own item, at the
 * reblog's time, credited to the post's author. A post only shows up as a
 * post item when its author is in the feed's author set; a reblog of a post
 * by someone else shows as the reblog item alone.
 *
 * `data.posts` and `data.reblogs` may be wider than the feed; this function
 * selects.
 */
export function selectFeedItems(data: FeedData): TimelineItem[] {
  const authors = new Set(feedAuthorIds(data.userId, data.follows));
  const reblogs = data.reblogs.filter(r => authors.has(r.userId));
  const reblogged = new Set(reblogs.map(r => r.postId));
  const posts = data.posts.filter(
    p => authors.has(p.authorId) || reblogged.has(p.id),
  );
  // buildTimeline makes a post item for every post it is given, so drop the
  // posts that are only there because a reblog points to them.
  return buildTimeline({ posts, reblogs, users: data.users }).filter(
    item => item.rebloggedBy !== undefined || authors.has(item.post.authorId),
  );
}

/** Read what the feed needs from IndexedDB and select the feed for `userId`. */
export async function loadFeed(userId: string): Promise<TimelineItem[]> {
  const follows = await getAllByIndex('follows', 'followerId', userId);
  const ids = feedAuthorIds(userId, follows);
  const [postGroups, reblogGroups, users] = await Promise.all([
    Promise.all(ids.map(id => getAllByIndex('posts', 'authorId', id))),
    Promise.all(ids.map(id => getAllByIndex('reblogs', 'userId', id))),
    getAll('users'),
  ]);
  const reblogs = reblogGroups.flat();
  const own = postGroups.flat();
  const have = new Set(own.map(p => p.id));
  const missing = [...new Set(reblogs.map(r => r.postId))].filter(
    id => !have.has(id),
  );
  const targets = (
    await Promise.all(missing.map(id => get('posts', id)))
  ).filter((p): p is Post => p !== undefined);
  return selectFeedItems({
    userId,
    follows,
    posts: [...own, ...targets],
    reblogs,
    users,
  });
}
