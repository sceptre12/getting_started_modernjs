import { describe, expect, it, vi } from 'vitest';
import { DB_NAME, DB_VERSION, getAll, putRecord } from './db';
import { useFreshStorage } from './test-support';
import { listUsers } from './index';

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
});
