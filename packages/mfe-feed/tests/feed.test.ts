import { describe, expect, it } from 'vitest';
import {
  del,
  followId,
  put,
  type Follow,
  type Post,
  type Reblog,
  type User,
} from '@funglr/contract';
import { loadFeed, selectFeedItems } from '../src/lib/feed';

const user = (id: string): User => ({
  id,
  firstName: id,
  lastName: 'Test',
  email: `${id}@test.funglr`,
  salt: 's',
  passwordHash: 'h',
  createdAt: 0,
});
const post = (id: string, authorId: string, createdAt: number): Post => ({
  id,
  authorId,
  kind: 'text',
  title: id,
  subject: 's',
  body: 'b',
  createdAt,
});
const reblog = (postId: string, userId: string, createdAt: number): Reblog => ({
  id: `${postId}:${userId}`,
  postId,
  userId,
  createdAt,
});
const follow = (followerId: string, followeeId: string): Follow => ({
  id: followId(followerId, followeeId),
  followerId,
  followeeId,
  createdAt: 0,
});
const label = (items: ReturnType<typeof selectFeedItems>) =>
  items.map(i => `${i.post.id}${i.rebloggedBy ? `<${i.rebloggedBy.id}` : ''}`);

const users = ['me', 'fan', 'other', 'nobody'].map(user);

describe('selectFeedItems (behaviour 33)', () => {
  const posts = [
    post('mine', 'me', 10),
    post('fans', 'fan', 20),
    post('others', 'other', 30),
    post('nobodys', 'nobody', 40),
  ];

  it('shows own posts and followed users posts, newest first', () => {
    const items = selectFeedItems({
      userId: 'me',
      follows: [follow('me', 'fan')],
      posts,
      reblogs: [],
      users,
    });
    expect(label(items)).toEqual(['fans', 'mine']);
  });

  it('shows own reblogs and reblogs by followed users as reblog items, at the reblog time', () => {
    const items = selectFeedItems({
      userId: 'me',
      follows: [follow('me', 'fan')],
      posts,
      reblogs: [
        reblog('nobodys', 'me', 50), // own reblog of an unfollowed user's post
        reblog('others', 'fan', 25), // followed user's reblog
        reblog('others', 'nobody', 60), // reblog by someone not followed
      ],
      users,
    });
    expect(label(items)).toEqual(['nobodys<me', 'others<fan', 'fans', 'mine']);
    const first = items[0];
    expect(first.at).toBe(50);
    expect(first.post.authorId).toBe('nobody');
  });

  it('does not show the reblogged post itself when only the reblogger is followed', () => {
    const items = selectFeedItems({
      userId: 'me',
      follows: [follow('me', 'fan')],
      posts,
      reblogs: [reblog('others', 'fan', 25)],
      users,
    });
    expect(label(items)).not.toContain('others');
  });

  it('shows both the post and a reblog of it when both qualify', () => {
    const items = selectFeedItems({
      userId: 'me',
      follows: [follow('me', 'fan'), follow('me', 'other')],
      posts,
      reblogs: [reblog('others', 'fan', 35)],
      users,
    });
    expect(label(items)).toEqual(['others<fan', 'others', 'fans', 'mine']);
  });

  it('ignores follows made by other users', () => {
    const items = selectFeedItems({
      userId: 'me',
      follows: [follow('fan', 'other'), follow('other', 'me')],
      posts,
      reblogs: [],
      users,
    });
    expect(label(items)).toEqual(['mine']);
  });

  it('unfollowing removes that user items, posts and reblogs', () => {
    const input = {
      userId: 'me',
      posts,
      reblogs: [reblog('others', 'fan', 25)],
      users,
    };
    const following = selectFeedItems({
      ...input,
      follows: [follow('me', 'fan')],
    });
    const unfollowed = selectFeedItems({ ...input, follows: [] });
    expect(label(following)).toEqual(['others<fan', 'fans', 'mine']);
    expect(label(unfollowed)).toEqual(['mine']);
  });

  it('is empty for a user with no posts who follows nobody', () => {
    expect(
      selectFeedItems({
        userId: 'nobody-here',
        follows: [],
        posts,
        reblogs: [],
        users,
      }),
    ).toEqual([]);
  });
});

describe('loadFeed (IndexedDB)', () => {
  it('reads the feed for a user and reacts to an unfollow', async () => {
    const ids = { me: 'lf-me', fan: 'lf-fan', other: 'lf-other' };
    for (const id of Object.values(ids)) {
      await put('users', user(id));
    }
    await put('posts', post('lf-mine', ids.me, 100));
    await put('posts', post('lf-fans', ids.fan, 200));
    await put('posts', post('lf-others', ids.other, 300));
    await put('reblogs', reblog('lf-others', ids.fan, 250));
    await put('follows', follow(ids.me, ids.fan));

    const feed = await loadFeed(ids.me);
    expect(label(feed)).toEqual(['lf-others<lf-fan', 'lf-fans', 'lf-mine']);

    await del('follows', followId(ids.me, ids.fan));
    expect(label(await loadFeed(ids.me))).toEqual(['lf-mine']);
  });

  it('returns an empty list for a user with nothing', async () => {
    await put('users', user('lf-lonely'));
    expect(await loadFeed('lf-lonely')).toEqual([]);
  });
});
