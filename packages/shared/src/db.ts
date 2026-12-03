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

export async function putRecord<T>(store: StoreName, value: T): Promise<void> {
  const db = await openDb();
  await wrap(db.transaction(store, 'readwrite').objectStore(store).put(value));
}

export async function deleteRecord(
  store: StoreName,
  id: string,
): Promise<void> {
  const db = await openDb();
  await wrap(db.transaction(store, 'readwrite').objectStore(store).delete(id));
}
