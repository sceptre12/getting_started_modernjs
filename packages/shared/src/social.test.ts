import { describe, expect, it } from 'vitest';
import { makeTextPost, makeUser } from './test-helpers';
import {
  ForbiddenActionError,
  addComment,
  deleteComment,
  getNotes,
  listComments,
  listFollowers,
  listFollowing,
  listLikes,
  listReblogs,
  listReblogsByUser,
  setFollow,
  setLike,
  setReblog,
  subscribe,
} from './index';
import type { DataChangedDetail } from './index';

describe('comments (DM-10)', () => {
  it('lets the comment author or the post author delete, nobody else', async () => {
    const author = await makeUser();
    const commenter = await makeUser();
    const stranger = await makeUser();
    const post = await makeTextPost(author);
    const first = await addComment(post.id, commenter.id, 'one');
    const second = await addComment(post.id, commenter.id, 'two');
    await expect(deleteComment(first.id, stranger.id)).rejects.toBeInstanceOf(
      ForbiddenActionError,
    );
    await deleteComment(first.id, commenter.id);
    await deleteComment(second.id, author.id);
    expect(await listComments(post.id)).toEqual([]);
  });

  it('refuses an empty comment', async () => {
    const author = await makeUser();
    const post = await makeTextPost(author);
    await expect(addComment(post.id, author.id, '   ')).rejects.toThrow();
  });
});

describe('likes and reblogs (DM-8, DM-9)', () => {
  it('allows a like on an own post and forbids an own reblog', async () => {
    const author = await makeUser();
    const post = await makeTextPost(author);
    await setLike(post.id, author.id, true);
    expect((await listLikes(post.id)).length).toBe(1);
    const error = await setReblog(post.id, author.id, true).catch(e => e);
    expect(error).toBeInstanceOf(ForbiddenActionError);
    expect(error.code).toBe('forbidden');
  });

  it('is idempotent and counts notes as likes plus reblogs', async () => {
    const author = await makeUser();
    const a = await makeUser();
    const b = await makeUser();
    const post = await makeTextPost(author);
    const seen: DataChangedDetail[] = [];
    subscribe(['likes', 'reblogs'], d => seen.push(d));
    await setLike(post.id, a.id, true);
    await setLike(post.id, a.id, true);
    await setLike(post.id, b.id, true);
    await setReblog(post.id, a.id, true);
    expect(seen.length).toBe(3);
    expect(await getNotes(post.id)).toBe(3);
    await setLike(post.id, a.id, false);
    await setLike(post.id, a.id, false);
    expect(await getNotes(post.id)).toBe(2);
    expect((await listReblogs(post.id)).length).toBe(1);
    expect((await listReblogsByUser(a.id)).map(r => r.id)).toEqual([
      `${post.id}:${a.id}`,
    ]);
    expect((await listLikes(post.id)).map(l => l.id)).toEqual([
      `${post.id}:${b.id}`,
    ]);
  });
});

describe('follows (DM-12)', () => {
  it('forbids following yourself', async () => {
    const me = await makeUser();
    await expect(setFollow(me.id, me.id, true)).rejects.toBeInstanceOf(
      ForbiddenActionError,
    );
  });

  it('sets and clears idempotently and lists both directions', async () => {
    const a = await makeUser();
    const b = await makeUser();
    await setFollow(a.id, b.id, true);
    await setFollow(a.id, b.id, true);
    expect((await listFollowing(a.id)).map(f => f.followeeId)).toEqual([b.id]);
    expect((await listFollowers(b.id)).map(f => f.followerId)).toEqual([a.id]);
    await setFollow(a.id, b.id, false);
    await setFollow(a.id, b.id, false);
    expect(await listFollowing(a.id)).toEqual([]);
    expect(await listFollowers(b.id)).toEqual([]);
  });
});
