// IndexedDB access primitives (no library). Every write goes through `tx`,
// which resolves only after the transaction completes and then emits one
// change event naming the stores written.
import { DB_NAME, DB_VERSION, STORE_SCHEMA, STORES } from './keys';
import { emitChange } from './events';
import type { IndexName, StoreName, StoreRecords } from './types';

let dbPromise: Promise<IDBDatabase> | undefined;

/** Open (and on first use create) the `funglr` database. Cached per contract copy. */
export function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open(DB_NAME, DB_VERSION);
      open.onupgradeneeded = () => {
        const db = open.result;
        for (const name of STORES) {
          if (!db.objectStoreNames.contains(name)) {
            const store = db.createObjectStore(name, { keyPath: 'id' });
            for (const index of STORE_SCHEMA[name].indexes) {
              store.createIndex(index.name, index.name, {
                unique: Boolean(index.unique),
              });
            }
          }
        }
      };
      open.onsuccess = () => {
        const db = open.result;
        // Another tab (or a test) upgrading or deleting the database: let go.
        db.onversionchange = () => {
          db.close();
          dbPromise = undefined;
        };
        resolve(db);
      };
      open.onerror = () => {
        dbPromise = undefined;
        reject(open.error);
      };
    });
  }
  return dbPromise;
}

/** Close the cached connection (tests). */
export async function closeDb(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise.catch(() => undefined);
    db?.close();
    dbPromise = undefined;
  }
}

/** Turn one request into a promise. */
export function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Run `fn` in one transaction over `stores`. Resolves with `fn`'s result once
 * the transaction has completed; a `readwrite` transaction then emits one
 * change event for `stores`. Inside `fn`, await only IndexedDB requests of
 * this transaction (awaiting anything else lets it auto-commit).
 */
export async function tx<T>(
  stores: StoreName[],
  mode: IDBTransactionMode,
  fn: (t: IDBTransaction) => T | Promise<T>,
): Promise<T> {
  const db = await openDb();
  const t = db.transaction(stores, mode);
  const done = new Promise<void>((resolve, reject) => {
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error ?? new Error('transaction aborted'));
  });
  let result: T;
  try {
    result = await fn(t);
  } catch (error) {
    try {
      t.abort();
    } catch {
      // already finished
    }
    await done.catch(() => undefined);
    throw error;
  }
  await done;
  if (mode === 'readwrite') {
    emitChange(stores);
  }
  return result;
}

function inTx<T>(
  store: StoreName,
  mode: IDBTransactionMode,
  t: IDBTransaction | undefined,
  fn: (s: IDBObjectStore) => Promise<T>,
): Promise<T> {
  if (t) {
    return fn(t.objectStore(store));
  }
  return tx([store], mode, inner => fn(inner.objectStore(store)));
}

export function get<S extends StoreName>(
  store: S,
  key: IDBValidKey,
  t?: IDBTransaction,
): Promise<StoreRecords[S] | undefined> {
  return inTx(store, 'readonly', t, s =>
    request(s.get(key) as IDBRequest<StoreRecords[S] | undefined>),
  );
}

export function getAll<S extends StoreName>(
  store: S,
  t?: IDBTransaction,
): Promise<StoreRecords[S][]> {
  return inTx(store, 'readonly', t, s =>
    request(s.getAll() as IDBRequest<StoreRecords[S][]>),
  );
}

export function getAllByIndex<S extends StoreName>(
  store: S,
  index: IndexName<S>,
  query: IDBValidKey | IDBKeyRange,
  t?: IDBTransaction,
): Promise<StoreRecords[S][]> {
  return inTx(store, 'readonly', t, s =>
    request(
      s.index(index as string).getAll(query) as IDBRequest<StoreRecords[S][]>,
    ),
  );
}

/** Insert or replace a record. Without `t`, runs its own readwrite transaction (and emits). */
export function put<S extends StoreName>(
  store: S,
  value: StoreRecords[S],
  t?: IDBTransaction,
): Promise<IDBValidKey> {
  return inTx(store, 'readwrite', t, s => request(s.put(value)));
}

/** Delete a key or key range. Without `t`, runs its own readwrite transaction (and emits). */
export function del(
  store: StoreName,
  key: IDBValidKey | IDBKeyRange,
  t?: IDBTransaction,
): Promise<undefined> {
  return inTx(store, 'readwrite', t, s => request(s.delete(key)));
}

export function count(store: StoreName, t?: IDBTransaction): Promise<number> {
  return inTx(store, 'readonly', t, s => request(s.count()));
}

export function countByIndex<S extends StoreName>(
  store: S,
  index: IndexName<S>,
  query: IDBValidKey | IDBKeyRange,
  t?: IDBTransaction,
): Promise<number> {
  return inTx(store, 'readonly', t, s =>
    request(s.index(index as string).count(query)),
  );
}
