import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeTextPost, makeUser } from './test-helpers';
import {
  getPost,
  listFeed,
  listProfileItems,
  setFollow,
  setReblog,
} from './index';

afterEach(() => vi.restoreAllMocks());

describe('listFeed and listProfileItems (ST-11, DM-13, DM-14)', () => {
  it('builds the feed from own posts, own reblogs and followees, newest first', async () => {
    const me = await makeUser();
    const friend = await makeUser();
    const stranger = await makeUser();
    const now = vi.spyOn(Date, 'now');
    now.mockReturnValue(100);
    const strangerPost = await makeTextPost(stranger, 'stranger');
    now.mockReturnValue(200);
    const myPost = await makeTextPost(me, 'mine');
    now.mockReturnValue(300);
    const friendPost = await makeTextPost(friend, 'friend');
    now.mockReturnValue(400);
    await setFollow(me.id, friend.id, true);
    await setReblog(strangerPost.id, me.id, true);

    const feed = await listFeed(me.id);
    expect(feed.map(item => item.id)).toEqual([
      `reblog:${strangerPost.id}:${me.id}`,
      `post:${friendPost.id}`,
      `post:${myPost.id}`,
    ]);
    expect(feed[0]).toEqual({
      id: `reblog:${strangerPost.id}:${me.id}`,
      kind: 'reblog',
      postId: strangerPost.id,
      rebloggerId: me.id,
      at: 400,
    });
    // The credited author of a reblog stays the original author (DM-14).
    const credited = await getPost(strangerPost.id);
    expect(credited?.authorId).toBe(stranger.id);
    expect(feed.some(item => item.id === `post:${strangerPost.id}`)).toBe(
      false,
    );
  });

  it('shows a followee reblog in the feed and does not leak other users', async () => {
    const me = await makeUser();
    const friend = await makeUser();
    const author = await makeUser();
    const post = await makeTextPost(author);
    await setFollow(me.id, friend.id, true);
    await setReblog(post.id, friend.id, true);
    expect((await listFeed(me.id)).map(i => i.id)).toEqual([
      `reblog:${post.id}:${friend.id}`,
    ]);
    expect(await listFeed(author.id)).toEqual([
      {
        id: `post:${post.id}`,
        kind: 'post',
        postId: post.id,
        at: post.createdAt,
      },
    ]);
  });

  it('breaks same-at ties by FeedItem id descending in both lists', async () => {
    const me = await makeUser();
    const other = await makeUser();
    const now = vi.spyOn(Date, 'now');
    now.mockReturnValue(1000);
    const own1 = await makeTextPost(me, 'o1');
    const own2 = await makeTextPost(me, 'o2');
    const otherPost = await makeTextPost(other, 'x');
    await setReblog(otherPost.id, me.id, true);
    const ids = [
      `post:${own1.id}`,
      `post:${own2.id}`,
      `reblog:${otherPost.id}:${me.id}`,
    ];
    const expected = ids.slice().sort().reverse();
    expect((await listFeed(me.id)).map(i => i.id)).toEqual(expected);
    expect((await listProfileItems(me.id)).map(i => i.id)).toEqual(expected);
  });

  it('lists a profile as the user own posts and reblogs only', async () => {
    const me = await makeUser();
    const friend = await makeUser();
    const friendPost = await makeTextPost(friend);
    const myPost = await makeTextPost(me);
    await setFollow(me.id, friend.id, true);
    await setReblog(friendPost.id, me.id, true);
    const ids = (await listProfileItems(me.id)).map(i => i.id);
    expect(ids.sort()).toEqual(
      [`post:${myPost.id}`, `reblog:${friendPost.id}:${me.id}`].sort(),
    );
  });
});
