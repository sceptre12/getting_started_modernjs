import { describe, expect, it } from 'vitest';
import { getRecord } from './db';
import { SESSION_KEY } from './session';
import {
  ALL_STORES,
  bytes,
  freeze,
  textPost,
  useFreshStorage,
  watch,
} from './test-support';
import {
  AUDIO_MIMES,
  IMAGE_MIMES,
  MAX_FILE_BYTES,
  addComment,
  countFollowers,
  countFollowing,
  createPost,
  createUser,
  deleteComment,
  deletePost,
  follow,
  getPost,
  getSessionUserId,
  getUser,
  isFollowing,
  isLiked,
  isReblogged,
  listComments,
  listFeed,
  listPosts,
  listPostsByAuthor,
  listProfileItems,
  listUsers,
  toggleLike,
  toggleReblog,
  unfollow,
  type Follow,
  type Like,
} from './index';

useFreshStorage();

const put = (store: string, id: string) => ({ store, op: 'put', id });
const del = (store: string, id: string) => ({ store, op: 'delete', id });

describe('comments', () => {
  it('addComment stamps createdAt, persists, emits and returns the record', async () => {
    freeze(777);
    const seen = watch(['comments']);
    const c = await addComment('p1', 'u1', 'hello');
    expect(c).toMatchObject({
      postId: 'p1',
      authorId: 'u1',
      body: 'hello',
      createdAt: 777,
    });
    expect(c.id).not.toBe('');
    expect(await listComments('p1')).toEqual([c]);
    expect(seen).toEqual([put('comments', c.id)]);
  });

  it('listComments returns the oldest first for one post only', async () => {
    const now = freeze(300);
    const late = await addComment('p1', 'u', 'late');
    now.mockReturnValue(100);
    const early = await addComment('p1', 'u', 'early');
    now.mockReturnValue(200);
    const mid = await addComment('p1', 'u', 'mid');
    await addComment('p2', 'u', 'other');
    expect((await listComments('p1')).map(c => c.id)).toEqual([
      early.id,
      mid.id,
      late.id,
    ]);
  });

  it('deleteComment removes the row and emits a delete', async () => {
    const c = await addComment('p1', 'u', 'x');
    const seen = watch(['comments']);
    await deleteComment(c.id);
    expect(await listComments('p1')).toEqual([]);
    expect(seen).toEqual([del('comments', c.id)]);
  });
});

describe('users', () => {
  it('createUser emits, getUser finds by id and listUsers lists users', async () => {
    freeze(55);
    const seen = watch(['users']);
    const a = await createUser({
      firstName: 'A',
      lastName: 'B',
      email: 'a@b.c',
      password: 'pw',
    });
    if (a === 'EMAIL_IN_USE') {
      throw new Error('unexpected');
    }
    await createPost(textPost('x'));
    expect(seen).toEqual([put('users', a.id)]);
    expect(a.createdAt).toBe(55);
    expect(await getUser(a.id)).toEqual(a);
    expect(await getUser('missing')).toBeUndefined();
    expect(await listUsers()).toEqual([a]);
  });
});

describe('follows', () => {
  it('follow stamps createdAt, emits once and ignores a duplicate', async () => {
    const now = freeze(10);
    const seen = watch(['follows']);
    await follow('a', 'b');
    now.mockReturnValue(20);
    await follow('a', 'b');
    expect(seen).toEqual([put('follows', 'a:b')]);
    expect((await getRecord<Follow>('follows', 'a:b'))?.createdAt).toBe(10);
  });

  it('unfollow emits a delete only when a follow existed', async () => {
    await follow('a', 'b');
    const seen = watch(['follows']);
    await unfollow('a', 'b');
    await unfollow('a', 'b');
    expect(seen).toEqual([del('follows', 'a:b')]);
  });

  it('counts followers and following by their own side', async () => {
    await follow('a', 'b');
    await follow('c', 'b');
    expect(await countFollowing('a')).toBe(1);
    expect(await countFollowing('b')).toBe(0);
    expect(await countFollowers('b')).toBe(2);
    expect(await countFollowers('a')).toBe(0);
    expect(await isFollowing('b', 'a')).toBe(false);
  });
});

describe('posts', () => {
  it('createPost keeps title, subject and body, persists and emits', async () => {
    const seen = watch(['posts']);
    const post = await createPost({
      kind: 'text',
      authorId: 'a',
      title: 'the title',
      subject: 'the subject',
      body: 'the body',
    });
    expect(post).toMatchObject({
      title: 'the title',
      subject: 'the subject',
      body: 'the body',
    });
    expect(await getPost(post.id)).toEqual(post);
    expect(seen).toEqual([put('posts', post.id)]);
  });

  it('listPosts lists posts only', async () => {
    const post = await createPost(textPost('a'));
    await addComment(post.id, 'u', 'c');
    expect(await listPosts()).toEqual([post]);
    expect(await listPostsByAuthor('a')).toEqual([post]);
  });

  it('text posts take no file mime and a blob larger than 1 MB is refused', async () => {
    await expect(
      createPost(
        textPost('a', {
          file: {
            name: 't.txt',
            mime: 'text/plain',
            size: 1,
            blob: bytes(1, 'text/plain'),
          },
        }),
      ),
    ).rejects.toMatchObject({ code: 'MIME' });
    const big = MAX_FILE_BYTES + 1;
    await expect(
      createPost({
        ...textPost('a'),
        kind: 'image',
        file: {
          name: 'x.png',
          mime: 'image/png',
          size: 5,
          blob: bytes(big, 'image/png'),
        },
      }),
    ).rejects.toMatchObject({ code: 'SIZE' });
  });

  it.each([
    ...IMAGE_MIMES.map(mime => ['image', mime] as const),
    ...AUDIO_MIMES.map(mime => ['audio', mime] as const),
  ])('a %s post accepts %s', async (kind, mime) => {
    const post = await createPost({
      ...textPost('a'),
      kind,
      file: { name: 'f', mime, size: 3, blob: bytes(3, mime) },
    });
    expect((await getPost(post.id))?.file?.mime).toBe(mime);
  });

  it('allow-lists name png, jpeg, gif and mpeg, wav, ogg', () => {
    expect([...IMAGE_MIMES]).toEqual(['image/png', 'image/jpeg', 'image/gif']);
    expect([...AUDIO_MIMES]).toEqual(['audio/mpeg', 'audio/wav', 'audio/ogg']);
  });

  it('deletePost emits each dependent delete and then the post delete', async () => {
    const post = await createPost(textPost('a'));
    const c = await addComment(post.id, 'u', 'c');
    await toggleLike(post.id, 'u1');
    await toggleReblog(post.id, 'u2');
    const seen = watch(ALL_STORES);
    await deletePost(post.id);
    expect(seen).toEqual([
      del('comments', c.id),
      del('likes', `${post.id}:u1`),
      del('reblogs', `${post.id}:u2`),
      del('posts', post.id),
    ]);
  });
});

describe('reactions', () => {
  it('toggleLike writes the likes store and emits put then delete', async () => {
    const seen = watch(ALL_STORES);
    expect(await toggleLike('p', 'u')).toBe(true);
    expect(await isLiked('p', 'u')).toBe(true);
    expect(await isReblogged('p', 'u')).toBe(false);
    expect((await getRecord<Like>('likes', 'p:u'))?.userId).toBe('u');
    expect(await getRecord('reblogs', 'p:u')).toBeUndefined();
    expect(await toggleLike('p', 'u')).toBe(false);
    expect(await isLiked('p', 'u')).toBe(false);
    expect(seen).toEqual([put('likes', 'p:u'), del('likes', 'p:u')]);
  });

  it('toggleReblog writes the reblogs store and reports isReblogged', async () => {
    const seen = watch(ALL_STORES);
    expect(await isReblogged('p', 'u')).toBe(false);
    await toggleReblog('p', 'u');
    expect(await isReblogged('p', 'u')).toBe(true);
    expect(await isLiked('p', 'u')).toBe(false);
    await toggleReblog('p', 'u');
    expect(await isReblogged('p', 'u')).toBe(false);
    expect(seen).toEqual([put('reblogs', 'p:u'), del('reblogs', 'p:u')]);
  });
});

describe('feeds', () => {
  it('listProfileItems puts the newest first', async () => {
    const now = freeze(100);
    const old = await createPost(textPost('u'));
    now.mockReturnValue(300);
    const fresh = await createPost(textPost('u'));
    now.mockReturnValue(200);
    await toggleReblog(old.id, 'u');
    const items = await listProfileItems('u');
    expect(items.map(i => i.at)).toEqual([300, 200, 100]);
    expect(items[0].post.id).toBe(fresh.id);
  });

  it('listFeed of a user with no follows lists own items', async () => {
    await createPost(textPost('u'));
    expect(await listFeed('u')).toHaveLength(1);
  });
});

describe('session', () => {
  it.each([
    ['a non-string userId', '{"userId":5}'],
    ['a missing userId', '{}'],
    ['invalid JSON', '{nope'],
  ])('getSessionUserId is null for %s', (_label, raw) => {
    localStorage.setItem(SESSION_KEY, raw);
    expect(getSessionUserId()).toBeNull();
  });
});
