import { describe, expect, it, vi } from 'vitest';
import { DB_NAME, DB_VERSION, getAll, putRecord } from './db';
import { useFreshStorage, watch } from './test-support';
import {
  addComment,
  createPost,
  deletePost,
  listComments,
  listPosts,
  listUsers,
  toggleLike,
} from './index';

useFreshStorage();

const openRaw = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const EXPECTED_INDEXES: Array<[string, string, boolean]> = [
  ['users', 'email', true],
  ['posts', 'authorId', false],
  ['posts', 'createdAt', false],
  ['comments', 'postId', false],
  ['comments', 'createdAt', false],
  ['likes', 'postId', false],
  ['likes', 'userId', false],
  ['reblogs', 'postId', false],
  ['reblogs', 'userId', false],
  ['follows', 'followerId', false],
  ['follows', 'followeeId', false],
];

describe('db', () => {
  it('opens database funglr at version 1 with the six stores', async () => {
    await listUsers();
    const db = await openRaw();
    expect(DB_NAME).toBe('funglr');
    expect(DB_VERSION).toBe(1);
    expect(db.version).toBe(1);
    expect(
      Array.from(db.objectStoreNames as unknown as ArrayLike<string>).sort(),
    ).toEqual(
      ['comments', 'follows', 'likes', 'posts', 'reblogs', 'users'].sort(),
    );
    db.close();
  });

  it.each(EXPECTED_INDEXES)(
    'store %s has index %s with unique=%s',
    async (store, field, unique) => {
      await listUsers();
      const db = await openRaw();
      const index = db
        .transaction(store, 'readonly')
        .objectStore(store)
        .index(field);
      expect(index.unique).toBe(unique);
      db.close();
    },
  );

  it('opens the database once and reuses the connection', async () => {
    const open = vi.spyOn(indexedDB, 'open');
    await listUsers();
    await listUsers();
    await getAll('posts');
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('getAll returns every record and putRecord overwrites an existing id', async () => {
    await putRecord('posts', { id: 'p1', n: 1 });
    await putRecord('posts', { id: 'p2', n: 2 });
    await putRecord('posts', { id: 'p1', n: 3 });
    const all = await getAll<{ id: string; n: number }>('posts');
    expect(all.sort((a, b) => a.id.localeCompare(b.id))).toEqual([
      { id: 'p1', n: 3 },
      { id: 'p2', n: 2 },
    ]);
  });

  it('putRecord rejects when the transaction aborts after the request succeeded', async () => {
    await listUsers();
    const { put } = IDBObjectStore.prototype;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (
      this: IDBObjectStore,
      ...args: Parameters<IDBObjectStore['put']>
    ) {
      const req = put.apply(this, args);
      const { transaction: tx } = this;
      req.addEventListener('success', () => tx.abort());
      return req;
    });
    await expect(putRecord('posts', { id: 'p1' })).rejects.toBeDefined();
    vi.restoreAllMocks();
    expect(await getAll('posts')).toEqual([]);
  });

  it('createPost does not emit or resolve when the commit aborts', async () => {
    await listUsers();
    const seen = watch(['posts']);
    const { put } = IDBObjectStore.prototype;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (
      this: IDBObjectStore,
      ...args: Parameters<IDBObjectStore['put']>
    ) {
      const req = put.apply(this, args);
      const { transaction: tx } = this;
      req.addEventListener('success', () => tx.abort());
      return req;
    });
    await expect(
      createPost({
        kind: 'text',
        authorId: 'u',
        title: 't',
        subject: 's',
        body: 'b',
      }),
    ).rejects.toBeDefined();
    expect(seen).toEqual([]);
    vi.restoreAllMocks();
    expect(await listPosts()).toEqual([]);
  });

  it('deletePost is atomic: a failure mid-cascade deletes nothing and emits nothing', async () => {
    const post = await createPost({
      kind: 'text',
      authorId: 'u',
      title: 't',
      subject: 's',
      body: 'b',
    });
    await addComment(post.id, 'u', 'hi');
    await toggleLike(post.id, 'u');
    const seen = watch(['posts', 'comments', 'likes', 'reblogs']);
    const { delete: del } = IDBObjectStore.prototype;
    vi.spyOn(IDBObjectStore.prototype, 'delete').mockImplementation(function (
      this: IDBObjectStore,
      ...args: Parameters<IDBObjectStore['delete']>
    ) {
      if (this.name === 'posts') {
        throw new Error('boom');
      }
      return del.apply(this, args);
    });
    await expect(deletePost(post.id)).rejects.toThrow('boom');
    vi.restoreAllMocks();
    expect(seen).toEqual([]);
    expect(await listPosts()).toHaveLength(1);
    expect(await listComments(post.id)).toHaveLength(1);
    expect(await getAll('likes')).toHaveLength(1);
  });
});
