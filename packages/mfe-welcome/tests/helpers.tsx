import { closeDb, endSession, DB_NAME } from '@funglr/contract';

/** Empty the database and the session between tests. */
export async function resetStorage(): Promise<void> {
  await closeDb();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
  endSession();
}
