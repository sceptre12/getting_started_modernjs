import type { Post, Reblog, TimelineItem, User } from './types';

export interface TimelineInput {
  /** The posts the caller selected, plus every post that a selected reblog points to. */
  posts: Post[];
  /** The reblogs the caller selected. */
  reblogs: Reblog[];
  /** Users, to name the rebloggers. */
  users: User[];
}

/**
 * Ordering only: turns already-selected posts and reblogs into timeline items,
 * newest first. A post item is at the post's time; a reblog item is at the
 * reblog's time, carries `rebloggedBy`, and stays credited to the post's author.
 * A reblog whose post or reblogger is not in the input is left out.
 */
export function buildTimeline({
  posts,
  reblogs,
  users,
}: TimelineInput): TimelineItem[] {
  const postById = new Map(posts.map(p => [p.id, p]));
  const userById = new Map(users.map(u => [u.id, u]));
  const items: TimelineItem[] = posts.map(post => ({
    post,
    at: post.createdAt,
  }));
  for (const reblog of reblogs) {
    const post = postById.get(reblog.postId);
    const rebloggedBy = userById.get(reblog.userId);
    if (post && rebloggedBy) {
      items.push({ post, rebloggedBy, at: reblog.createdAt });
    }
  }
  return items.sort((a, b) => b.at - a.at);
}
