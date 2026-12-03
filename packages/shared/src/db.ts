import type { StoreName } from './types';

export const DB_NAME = 'funglr';
export const DB_VERSION = 1;

type StoreSpec = { name: StoreName; indexes: Array<[string, boolean]> };

const STORES: StoreSpec[] = [
  { name: 'users', indexes: [['email', true]] },
  {
    name: 'posts',
    indexes: [
      ['authorId', false],
      ['createdAt', false],
    ],
  },
  {
    name: 'comments',
    indexes: [
      ['postId', false],
      ['createdAt', false],
    ],
  },
  {
    name: 'likes',
    indexes: [
      ['postId', false],
      ['userId', false],
    ],
  },
  {
    name: 'reblogs',
    indexes: [
      ['postId', false],
      ['userId', false],
    ],
  },
  {
    name: 'follows',
    indexes: [
      ['followerId', false],
      ['followeeId', false],
    ],
  },
];

const opened = new WeakMap<IDBFactory, Promise<IDBDatabase>>();

function openDb(): Promise<IDBDatabase> {
  const factory = indexedDB;
  let pending = opened.get(factory);
  if (!pending) {
    pending = new Promise<IDBDatabase>((resolve, reject) => {
      const req = factory.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const spec of STORES) {
          const store = db.createObjectStore(spec.name, { keyPath: 'id' });
          for (const [field, unique] of spec.indexes) {
            store.createIndex(field, field, { unique });
          }
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    opened.set(factory, pending);
  }
  return pending;
}

function wrap<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getRecord<T>(
  store: StoreName,
  id: string,
): Promise<T | undefined> {
  const db = await openDb();
  return wrap<T | undefined>(
    db.transaction(store, 'readonly').objectStore(store).get(id),
  );
}

export async function getAll<T>(store: StoreName): Promise<T[]> {
  const db = await openDb();
  return wrap<T[]>(
    db.transaction(store, 'readonly').objectStore(store).getAll(),
  );
}

export async function getAllByIndex<T>(
  store: StoreName,
  index: string,
  value: string,
): Promise<T[]> {
  const db = await openDb();
  return wrap<T[]>(
    db
      .transaction(store, 'readonly')
      .objectStore(store)
      .index(index)
      .getAll(IDBKeyRange.bound(value, value)),
  );
}

/**
 * Runs `body` in one readwrite transaction over `stores`. Resolves with the
 * body's result only after the transaction commits (tx.oncomplete); rejects
 * if it aborts or errors, so callers emit change events only for durable data.
 */
export async function runWrite<R>(
  stores: StoreName[],
  body: (tx: IDBTransaction) => Promise<R>,
): Promise<R> {
  const db = await openDb();
  return new Promise<R>((resolve, reject) => {
    const tx = db.transaction(stores, 'readwrite');
    let result: R;
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'));
    tx.onerror = () => reject(tx.error);
    body(tx).then(
      value => {
        result = value;
      },
      error => {
        reject(error);
        try {
          tx.abort();
        } catch {
          // already finished
        }
      },
    );
  });
}

export async function putRecord<T>(store: StoreName, value: T): Promise<void> {
  await runWrite([store], async tx => {
    await wrap(tx.objectStore(store).put(value));
  });
}

export async function deleteRecord(
  store: StoreName,
  id: string,
): Promise<void> {
  await runWrite([store], async tx => {
    await wrap(tx.objectStore(store).delete(id));
  });
}

/** Deletes a post and its comments, likes and reblogs in one transaction; returns the deleted ids by store. */
export async function deletePostCascade(
  postId: string,
): Promise<Record<'comments' | 'likes' | 'reblogs', string[]>> {
  const dependents = ['comments', 'likes', 'reblogs'] as const;
  return runWrite([...dependents, 'posts'], async tx => {
    const removed: Record<'comments' | 'likes' | 'reblogs', string[]> = {
      comments: [],
      likes: [],
      reblogs: [],
    };
    for (const name of dependents) {
      const store = tx.objectStore(name);
      const rows = await wrap<Array<{ id: string }>>(
        store.index('postId').getAll(IDBKeyRange.bound(postId, postId)),
      );
      for (const row of rows) {
        await wrap(store.delete(row.id));
        removed[name].push(row.id);
      }
    }
    await wrap(tx.objectStore('posts').delete(postId));
    return removed;
  });
}
