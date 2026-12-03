import { getAllByIndex, getRecord } from './db';
import type { FeedItem, Follow, Post, Reblog } from './types';

async function itemsOf(userId: string): Promise<FeedItem[]> {
  const posts = await getAllByIndex<Post>('posts', 'authorId', userId);
  const reblogs = await getAllByIndex<Reblog>('reblogs', 'userId', userId);
  const items: FeedItem[] = posts.map(post => ({ post, at: post.createdAt }));
  for (const reblog of reblogs) {
    const post = await getRecord<Post>('posts', reblog.postId);
    if (post) {
      items.push({ post, rebloggedBy: userId, at: reblog.createdAt });
    }
  }
  return items;
}

const newestFirst = (a: FeedItem, b: FeedItem) => b.at - a.at;

/** The user's posts and reblogs, newest first. */
export async function listProfileItems(userId: string): Promise<FeedItem[]> {
  return (await itemsOf(userId)).sort(newestFirst);
}

/** Own items plus items of followed users, newest first by `at`. */
export async function listFeed(userId: string): Promise<FeedItem[]> {
  const follows = await getAllByIndex<Follow>('follows', 'followerId', userId);
  const ids = [userId, ...follows.map(f => f.followeeId)];
  const all = (await Promise.all(ids.map(itemsOf))).flat();
  return all.sort(newestFirst);
}
