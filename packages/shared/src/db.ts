// The one module that opens the `funglr` database (ST-1) and runs
// transactions. Events are emitted only after a transaction commits (EV-3).
import { DB_NAME, DB_VERSION, INDEXES, STORES } from './constants';
import type { StoreName } from './constants';
import { emitDataChanged } from './events';
import type { DataChangedDetail } from './types';

let connection: Promise<IDBDatabase> | null = null;

function createSchema(db: IDBDatabase): void {
  STORES.forEach(name => {
    const store = db.createObjectStore(name, { keyPath: 'id' });
    const indexes = INDEXES[name] as Record<string, string>;
    Object.keys(indexes).forEach(indexName => {
      store.createIndex(indexName, indexes[indexName], {
        unique: name === 'users' && indexName === 'email',
      });
    });
  });
}

export function openDb(): Promise<IDBDatabase> {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => createSchema(request.result);
      request.onsuccess = () => {
        const db = request.result;
        // Let a delete or an upgrade from another copy proceed.
        db.onversionchange = () => {
          db.close();
          connection = null;
        };
        db.onclose = () => {
          connection = null;
        };
        resolve(db);
      };
      request.onerror = () => {
        connection = null;
        reject(request.error);
      };
    });
  }
  return connection;
}

export function request<T>(source: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    source.onsuccess = () => resolve(source.result);
    source.onerror = () => reject(source.error);
  });
}

export interface TxContext {
  get: <T>(store: StoreName, id: string) => Promise<T | undefined>;
  getAll: <T>(store: StoreName) => Promise<T[]>;
  getAllByIndex: <T>(
    store: StoreName,
    index: string,
    key: string,
  ) => Promise<T[]>;
  countByIndex: (
    store: StoreName,
    index: string,
    key: string,
  ) => Promise<number>;
  put: <V extends { id: string }>(
    store: StoreName,
    value: V,
  ) => Promise<void>;
  remove: (store: StoreName, id: string) => Promise<void>;
}

// Runs `work` inside one transaction over `stores`. Reads, checks and writes
// of the work all share that transaction (ST-8). A throw aborts it and no
// event is sent; after commit one event is sent per written row.
export async function transact<T>(
  stores: readonly StoreName[],
  mode: IDBTransactionMode,
  work: (ctx: TxContext) => Promise<T>,
): Promise<T> {
  const db = await openDb();
  const tx = db.transaction(stores.slice(), mode);
  const changes: DataChangedDetail[] = [];
  const finished = new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error || new Error('transaction aborted'));
    tx.onerror = () => reject(tx.error);
  });
  finished.catch(() => undefined);

  const ctx: TxContext = {
    get: <R>(store: StoreName, id: string) =>
      request<R | undefined>(tx.objectStore(store).get(id)),
    getAll: <R>(store: StoreName) =>
      request<R[]>(tx.objectStore(store).getAll()),
    getAllByIndex: <R>(store: StoreName, index: string, key: string) =>
      request<R[]>(tx.objectStore(store).index(index).getAll(key)),
    countByIndex: (store: StoreName, index: string, key: string) =>
      request<number>(tx.objectStore(store).index(index).count(key)),
    put: async (store, value) => {
      await request(tx.objectStore(store).put(value));
      changes.push({ store, op: 'put', id: value.id });
    },
    remove: async (store, id) => {
      await request(tx.objectStore(store).delete(id));
      changes.push({ store, op: 'delete', id });
    },
  };

  let result: T;
  try {
    result = await work(ctx);
  } catch (error) {
    try {
      tx.abort();
    } catch {
      // already finished or aborting
    }
    await finished.catch(() => undefined);
    throw error;
  }
  await finished;
  changes.forEach(emitDataChanged);
  return result;
}
