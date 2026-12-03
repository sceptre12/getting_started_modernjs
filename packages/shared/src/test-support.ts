import 'fake-indexeddb/auto';
import { Blob as NodeBlob } from 'node:buffer';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, vi } from 'vitest';
import { onChange, type ChangeDetail, type StoreName } from './index';

export const bytes = (n: number, type: string) =>
  new NodeBlob([new Uint8Array(n)], { type }) as unknown as Blob;

const offs: Array<() => void> = [];

/** Fresh IndexedDB and localStorage per test; mocks and listeners removed after. */
export function useFreshStorage(): void {
  beforeEach(() => {
    vi.stubGlobal('indexedDB', new IDBFactory());
    localStorage.clear();
  });
  afterEach(() => {
    while (offs.length > 0) {
      offs.pop()?.();
    }
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
}

/** Records every change event of the listed stores (removed after the test). */
export function watch(stores: StoreName[]): ChangeDetail[] {
  const seen: ChangeDetail[] = [];
  offs.push(onChange(stores, d => seen.push(d)));
  return seen;
}

export const ALL_STORES: StoreName[] = [
  'users',
  'posts',
  'comments',
  'likes',
  'reblogs',
  'follows',
];

export const freeze = (t: number) => vi.spyOn(Date, 'now').mockReturnValue(t);

export const textPost = (authorId: string, extra: object = {}) => ({
  kind: 'text' as const,
  authorId,
  title: 'T',
  subject: 'S',
  body: 'B',
  ...extra,
});
