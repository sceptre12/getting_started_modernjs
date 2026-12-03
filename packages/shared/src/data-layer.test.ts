import 'fake-indexeddb/auto';
import { Blob as NodeBlob } from 'node:buffer';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_FILE_BYTES,
  addComment,
  countFollowers,
  countFollowing,
  createPost,
  createUser,
  deletePost,
  follow,
  getPost,
  isFollowing,
  listComments,
  listFeed,
  listPostsByAuthor,
  listProfileItems,
  notesCount,
  toggleLike,
  toggleReblog,
  verifyLogin,
  clearSession,
  getSessionUserId,
  setSession,
  onSession,
  unfollow,
} from './index';

const bytes = (n: number, type: string) =>
  new NodeBlob([new Uint8Array(n)], { type }) as unknown as Blob;

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  localStorage.clear();
});

describe('data layer', () => {
  it('20 posts of 1 MB are stored and read back', async () => {
    const created = [];
    for (let i = 0; i < 20; i += 1) {
      created.push(
        await createPost({
          kind: 'image',
          authorId: 'a1',
          title: `t${i}`,
          subject: 's',
          body: 'b',
          file: {
            name: `f${i}.png`,
            mime: 'image/png',
            size: MAX_FILE_BYTES,
            blob: bytes(MAX_FILE_BYTES, 'image/png'),
          },
        }),
      );
    }
    const list = await listPostsByAuthor('a1');
    expect(list).toHaveLength(20);
    for (const post of created) {
      const back = await getPost(post.id);
      expect(back?.file?.blob.size).toBe(MAX_FILE_BYTES);
      expect(back?.file?.size).toBe(1048576);
    }
  });

  it('delete cascade removes comments likes and reblogs', async () => {
    const post = await createPost({
      kind: 'text',
      authorId: 'a',
      title: 't',
      subject: 's',
      body: 'b',
    });
    await addComment(post.id, 'u1', 'hi');
    await toggleLike(post.id, 'u1');
    await toggleReblog(post.id, 'u2');
    expect(await notesCount(post.id)).toBe(2);
    await deletePost(post.id);
    expect(await getPost(post.id)).toBeUndefined();
    expect(await listComments(post.id)).toEqual([]);
    expect(await notesCount(post.id)).toBe(0);
    expect(await listProfileItems('u2')).toEqual([]);
  });

  it('notes count equals likes plus reblogs', async () => {
    const post = await createPost({
      kind: 'text',
      authorId: 'a',
      title: 't',
      subject: 's',
      body: 'b',
    });
    expect(await toggleLike(post.id, 'u1')).toBe(true);
    await toggleLike(post.id, 'u2');
    await toggleReblog(post.id, 'u3');
    expect(await notesCount(post.id)).toBe(3);
    expect(await toggleLike(post.id, 'u1')).toBe(false);
    expect(await notesCount(post.id)).toBe(2);
  });

  it('feed ordering is newest first', async () => {
    const now = vi.spyOn(Date, 'now');
    const mk = async (t: number, authorId: string) => {
      now.mockReturnValue(t);
      return createPost({
        kind: 'text',
        authorId,
        title: `p${t}`,
        subject: 's',
        body: 'b',
      });
    };
    const own = await mk(100, 'me');
    const theirs = await mk(200, 'them');
    await mk(300, 'stranger');
    now.mockReturnValue(250);
    await follow('me', 'them');
    await toggleReblog(own.id, 'them');
    now.mockReturnValue(400);
    await toggleReblog(theirs.id, 'me');
    const feed = await listFeed('me');
    expect(feed.map(i => i.at)).toEqual([400, 250, 200, 100]);
    expect(feed[0]).toMatchObject({ rebloggedBy: 'me' });
    expect(feed[1]).toMatchObject({ rebloggedBy: 'them' });
    now.mockRestore();
  });

  it('createPost rejects an off-list mime', async () => {
    const base = { authorId: 'a', title: 't', subject: 's', body: 'b' };
    await expect(
      createPost({
        ...base,
        kind: 'image',
        file: {
          name: 'x.webp',
          mime: 'image/webp',
          size: 10,
          blob: bytes(10, 'image/webp'),
        },
      }),
    ).rejects.toMatchObject({ code: 'MIME' });
    await expect(
      createPost({
        ...base,
        kind: 'audio',
        file: {
          name: 'x.png',
          mime: 'image/png',
          size: 10,
          blob: bytes(10, 'image/png'),
        },
      }),
    ).rejects.toMatchObject({ code: 'MIME' });
    expect(await listPostsByAuthor('a')).toEqual([]);
  });

  it('createPost rejects an oversize file', async () => {
    const size = MAX_FILE_BYTES + 1;
    await expect(
      createPost({
        kind: 'audio',
        authorId: 'a',
        title: 't',
        subject: 's',
        body: 'b',
        file: {
          name: 'x.mp3',
          mime: 'audio/mpeg',
          size,
          blob: bytes(size, 'audio/mpeg'),
        },
      }),
    ).rejects.toMatchObject({ code: 'SIZE' });
  });

  it('creates users, hashes passwords and verifies login', async () => {
    const u = await createUser({
      firstName: 'A',
      lastName: 'B',
      email: 'a@b.c',
      password: 'pw',
    });
    if (u === 'EMAIL_IN_USE') {
      throw new Error('unexpected');
    }
    expect(u.passwordHash).toMatch(/^[0-9a-f]{64}$/);
    expect(u.passwordHash).not.toContain('pw');
    const abc = await createUser({
      firstName: 'E',
      lastName: 'F',
      email: 'e@f.g',
      password: 'abc',
    });
    expect(abc === 'EMAIL_IN_USE' ? '' : abc.passwordHash).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
    expect(
      await createUser({
        firstName: 'C',
        lastName: 'D',
        email: 'a@b.c',
        password: 'x',
      }),
    ).toBe('EMAIL_IN_USE');
    expect((await verifyLogin('a@b.c', 'pw'))?.id).toBe(u.id);
    expect(await verifyLogin('a@b.c', 'bad')).toBeNull();
  });

  it('follows count, refuse self-follow and unfollow', async () => {
    await follow('a', 'a');
    expect(await countFollowing('a')).toBe(0);
    await follow('a', 'b');
    expect(await isFollowing('a', 'b')).toBe(true);
    expect(await countFollowers('b')).toBe(1);
    await unfollow('a', 'b');
    expect(await isFollowing('a', 'b')).toBe(false);
  });

  it('session uses localStorage funglr.session and emits', () => {
    const seen: Array<string | null> = [];
    const off = onSession(d => seen.push(d.userId));
    expect(getSessionUserId()).toBeNull();
    setSession('u-1');
    expect(localStorage.getItem('funglr.session')).toBe('{"userId":"u-1"}');
    expect(getSessionUserId()).toBe('u-1');
    clearSession();
    expect(getSessionUserId()).toBeNull();
    off();
    expect(seen).toEqual(['u-1', null]);
  });
});
