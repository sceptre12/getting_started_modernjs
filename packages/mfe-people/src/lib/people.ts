import {
  buildTimeline,
  del,
  followId,
  get,
  getAll,
  getAllByIndex,
  put,
  stamp,
  tx,
  type TimelineItem,
  type User,
} from '@funglr/contract';

export function fullName(user: Pick<User, 'firstName' | 'lastName'>): string {
  return `${user.firstName} ${user.lastName}`;
}

/** Other users, in a stable order (last name, first name, then id). */
export function sortUsers(users: User[]): User[] {
  return [...users].sort(
    (a, b) =>
      a.lastName.localeCompare(b.lastName) ||
      a.firstName.localeCompare(b.firstName) ||
      a.id.localeCompare(b.id),
  );
}

/** Behaviour 32: every user except the viewer. */
export async function listOtherUsers(viewerId: string): Promise<User[]> {
  const users = await getAll('users');
  return sortUsers(users.filter(user => user.id !== viewerId));
}

export async function isFollowing(
  followerId: string,
  followeeId: string,
): Promise<boolean> {
  return Boolean(await get('follows', followId(followerId, followeeId)));
}

/**
 * Behaviour 31: flip the follow between two users in one transaction (the
 * composite key makes a double click idempotent). Following yourself is
 * refused. Resolves with the new state.
 */
export async function toggleFollow(
  followerId: string,
  followeeId: string,
): Promise<boolean> {
  if (followerId === followeeId) {
    return false;
  }
  const id = followId(followerId, followeeId);
  return tx(['follows'], 'readwrite', async t => {
    if (await get('follows', id, t)) {
      await del('follows', id, t);
      return false;
    }
    await put('follows', { id, followerId, followeeId, createdAt: stamp() }, t);
    return true;
  });
}

/** Behaviour 31: follower and following counts of a user. */
export async function followCounts(
  userId: string,
): Promise<{ followers: number; following: number }> {
  const [followers, following] = await Promise.all([
    getAllByIndex('follows', 'followeeId', userId),
    getAllByIndex('follows', 'followerId', userId),
  ]);
  return { followers: followers.length, following: following.length };
}

/**
 * Behaviour 30: the user's own posts and own reblogs, newest first. Ordering
 * comes from the contract's `buildTimeline`; selection is here.
 */
export async function profileItems(userId: string): Promise<TimelineItem[]> {
  const [own, reblogs, users] = await Promise.all([
    getAllByIndex('posts', 'authorId', userId),
    getAllByIndex('reblogs', 'userId', userId),
    getAll('users'),
  ]);
  const reblogged = (
    await Promise.all(reblogs.map(r => get('posts', r.postId)))
  ).flatMap(p => (p ? [p] : []));
  const byId = new Map([...reblogged, ...own].map(p => [p.id, p]));
  const items = buildTimeline({
    posts: [...byId.values()],
    reblogs,
    users,
  });
  // buildTimeline emits a plain item for every post it is given; a profile
  // shows plain items only for the user's own posts.
  return items.filter(
    item => item.rebloggedBy !== undefined || item.post.authorId === userId,
  );
}
