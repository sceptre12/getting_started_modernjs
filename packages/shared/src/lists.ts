// The one implementation of the feed and the profile list (ST-11, DM-13,
// DM-14). A reblog row keeps the original post, so its credited author is
// the post's author; `rebloggerId` names who reblogged it.
import { transact } from './db';
import type { TxContext } from './db';
import { newestFirst } from './sort';
import type { FeedItem, Follow, Post, Reblog } from './types';

async function itemsFor(
  ctx: TxContext,
  userIds: string[],
): Promise<FeedItem[]> {
  const items: FeedItem[] = [];
  for (const userId of userIds) {
    const posts = await ctx.getAllByIndex<Post>('posts', 'authorId', userId);
    posts.forEach(post =>
      items.push({
        id: `post:${post.id}`,
        kind: 'post',
        postId: post.id,
        at: post.createdAt,
      }),
    );
    const reblogs = await ctx.getAllByIndex<Reblog>(
      'reblogs',
      'userId',
      userId,
    );
    for (const reblog of reblogs) {
      if (!(await ctx.get<Post>('posts', reblog.postId))) {
        continue;
      }
      items.push({
        id: `reblog:${reblog.postId}:${userId}`,
        kind: 'reblog',
        postId: reblog.postId,
        rebloggerId: userId,
        at: reblog.createdAt,
      });
    }
  }
  return newestFirst(items, item => item.at);
}

export function listFeed(userId: string): Promise<FeedItem[]> {
  return transact(['posts', 'reblogs', 'follows'], 'readonly', async ctx => {
    const follows = await ctx.getAllByIndex<Follow>(
      'follows',
      'followerId',
      userId,
    );
    const authors = [userId];
    follows.forEach(follow => {
      if (authors.indexOf(follow.followeeId) === -1) {
        authors.push(follow.followeeId);
      }
    });
    return itemsFor(ctx, authors);
  });
}

export function listProfileItems(userId: string): Promise<FeedItem[]> {
  return transact(['posts', 'reblogs'], 'readonly', ctx =>
    itemsFor(ctx, [userId]),
  );
}
