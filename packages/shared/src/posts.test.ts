import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeFile, makeTextPost, makeUser } from './test-helpers';
import {
  ForbiddenActionError,
  ValidationError,
  addComment,
  createPost,
  deletePost,
  getPost,
  listComments,
  listLikes,
  listPosts,
  listPostsByAuthor,
  listReblogs,
  setLike,
  setReblog,
  subscribe,
} from './index';
import type { DataChangedDetail } from './index';

afterEach(() => vi.restoreAllMocks());

describe('createPost (DM-6, DM-7)', () => {
  it('stores a text post and requires title, subject and body', async () => {
    const author = await makeUser();
    const post = await makeTextPost(author);
    expect(await getPost(post.id)).toEqual(post);
    const base = {
      authorId: author.id,
      kind: 'text' as const,
      title: 't',
      subject: 's',
    };
    await expect(createPost({ ...base, body: '  ' })).rejects.toBeInstanceOf(
      ValidationError,
    );
    await expect(
      createPost({ ...base, title: ' ', body: 'b' }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('stores an image post with the listed mimeType and requires the file', async () => {
    const author = await makeUser();
    const base = {
      authorId: author.id,
      kind: 'image' as const,
      title: 't',
      subject: 's',
    };
    await expect(createPost(base)).rejects.toBeInstanceOf(ValidationError);
    const post = await createPost({
      ...base,
      file: makeFile('a.png', 100, 'image/png'),
    });
    expect(post.file?.mimeType).toBe('image/png');
    expect(post.file?.size).toBe(100);
    expect(post.file?.name).toBe('a.png');
    await expect(
      createPost({ ...base, file: makeFile('a.png', 1048577, 'image/png') }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      createPost({ ...base, file: makeFile('a.bmp', 10, 'image/bmp') }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  // Carried row S3-2: the stored mimeType comes from the list, not File.type.
  it('stores audio with optional body and the listed mimeType for an empty-type .ogg', async () => {
    const author = await makeUser();
    const post = await createPost({
      authorId: author.id,
      kind: 'audio',
      title: 't',
      subject: 's',
      file: makeFile('song.ogg', 50, ''),
    });
    expect(post.file?.mimeType).toBe('audio/ogg');
    expect(post.body).toBeUndefined();
  });

  it('refuses a post for an unknown author', async () => {
    await expect(
      createPost({
        authorId: 'ghost',
        kind: 'text',
        title: 't',
        subject: 's',
        body: 'b',
      }),
    ).rejects.toThrow('User not found');
  });
});

describe('lists (DM-13)', () => {
  it('orders posts newest first and breaks ties by id descending', async () => {
    const author = await makeUser();
    const now = vi.spyOn(Date, 'now');
    now.mockReturnValue(1000);
    const a = await makeTextPost(author, 'a');
    const b = await makeTextPost(author, 'b');
    now.mockReturnValue(2000);
    const c = await makeTextPost(author, 'c');
    const tied = [a.id, b.id].sort().reverse();
    expect((await listPosts()).map(p => p.id)).toEqual([c.id, ...tied]);
    expect((await listPostsByAuthor(author.id)).map(p => p.id)).toEqual([
      c.id,
      ...tied,
    ]);
  });

  it('orders comments oldest first and breaks ties by id ascending', async () => {
    const author = await makeUser();
    const post = await makeTextPost(author);
    const now = vi.spyOn(Date, 'now');
    now.mockReturnValue(5000);
    const late = await addComment(post.id, author.id, 'late');
    now.mockReturnValue(1000);
    const x = await addComment(post.id, author.id, 'x');
    const y = await addComment(post.id, author.id, 'y');
    const tied = [x.id, y.id].sort();
    expect((await listComments(post.id)).map(c => c.id)).toEqual([
      ...tied,
      late.id,
    ]);
  });
});

describe('deletePost (DM-11, ST-7, ST-8)', () => {
  it('is author-only', async () => {
    const author = await makeUser();
    const other = await makeUser();
    const post = await makeTextPost(author);
    await expect(deletePost(post.id, other.id)).rejects.toBeInstanceOf(
      ForbiddenActionError,
    );
    expect(await getPost(post.id)).toBeDefined();
  });

  it('removes the post and its comments, likes and reblogs', async () => {
    const author = await makeUser();
    const other = await makeUser();
    const post = await makeTextPost(author);
    const keep = await makeTextPost(author, 'keep');
    await addComment(post.id, other.id, 'c');
    await addComment(keep.id, other.id, 'kept');
    await setLike(post.id, other.id, true);
    await setReblog(post.id, other.id, true);
    await deletePost(post.id, author.id);
    expect(await getPost(post.id)).toBeUndefined();
    expect(await listComments(post.id)).toEqual([]);
    expect(await listLikes(post.id)).toEqual([]);
    expect(await listReblogs(post.id)).toEqual([]);
    expect((await listComments(keep.id)).length).toBe(1);
  });

  it('sends events only after commit, one per removed row, with no Blob or hash', async () => {
    const author = await makeUser();
    const other = await makeUser();
    const post = await createPost({
      authorId: author.id,
      kind: 'image',
      title: 't',
      subject: 's',
      file: makeFile('a.png', 10, 'image/png'),
    });
    await addComment(post.id, other.id, 'c');
    await setLike(post.id, other.id, true);
    const seen: DataChangedDetail[] = [];
    subscribe(['posts', 'comments', 'likes', 'reblogs', 'users'], d =>
      seen.push(d),
    );
    await deletePost(post.id, author.id);
    expect(seen.map(d => `${d.store}:${d.op}`).sort()).toEqual([
      'comments:delete',
      'likes:delete',
      'posts:delete',
    ]);
    seen.forEach(d =>
      expect(Object.keys(d).sort()).toEqual(['id', 'op', 'store']),
    );
  });

  it('leaves no orphan when a write races a delete', async () => {
    const author = await makeUser();
    const other = await makeUser();
    for (let i = 0; i < 5; i += 1) {
      const post = await makeTextPost(author, `race${i}`);
      const writes = [
        addComment(post.id, other.id, 'c1'),
        setLike(post.id, other.id, true),
        deletePost(post.id, author.id),
        addComment(post.id, other.id, 'c2'),
        setReblog(post.id, other.id, true),
      ].map(p =>
        p.then(
          () => 'ok',
          () => 'rejected',
        ),
      );
      await Promise.all(writes);
      expect(await getPost(post.id)).toBeUndefined();
      expect(await listComments(post.id)).toEqual([]);
      expect(await listLikes(post.id)).toEqual([]);
      expect(await listReblogs(post.id)).toEqual([]);
    }
  });
});
