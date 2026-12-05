import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

const DATABASE_NAME = 'funglr';

// Resolves once the `funglr` database is gone (or no one holds it open).
function resetDatabase(): Promise<void> {
  return new Promise(resolve => {
    const request = indexedDB.deleteDatabase(DATABASE_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });
}

async function resetState(): Promise<void> {
  localStorage.clear();
  await resetDatabase();
}

beforeEach(resetState);

afterEach(async () => {
  cleanup();
  await resetState();
});
