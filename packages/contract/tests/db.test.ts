import { describe, expect, it } from 'vitest';
import {
  CHANGE_EVENT,
  MAX_FILE_BYTES,
  count,
  countByIndex,
  del,
  get,
  getAll,
  getAllByIndex,
  put,
  tx,
  type ChangeTopic,
  type Post,
  type StoredFile,
} from '../src';

const post = (id: string, authorId: string, createdAt: number): Post => ({
  id,
  authorId,
  kind: 'text',
  title: `title ${id}`,
  subject: 'subject',
  body: 'body',
  createdAt,
});

describe('db', () => {
  it('stores and reads back a 1 MB ArrayBuffer file', async () => {
    const bytes = new Uint8Array(MAX_FILE_BYTES);
    for (let i = 0; i < bytes.length; i += 4096) {
      bytes[i] = i % 251;
    }
    const file: StoredFile = {
      id: 'f-1mb',
      postId: 'p-1mb',
      name: 'big.png',
      mime: 'image/png',
      size: bytes.byteLength,
      data: bytes.buffer,
    };
    await put('files', file);
    const back = await get('files', 'f-1mb');
    expect(back?.size).toBe(MAX_FILE_BYTES);
    expect(back?.data.byteLength).toBe(MAX_FILE_BYTES);
    expect(new Uint8Array(back?.data ?? new ArrayBuffer(0))[4096]).toBe(
      4096 % 251,
    );
  });

  it('emits one change event, after the transaction has committed', async () => {
    const seen: { stores: ChangeTopic[]; visible: boolean }[] = [];
    const pending: Promise<void>[] = [];
    const listener = (e: Event) => {
      const { stores } = (e as CustomEvent<{ stores: ChangeTopic[] }>).detail;
      // The write must already be readable when the event fires.
      pending.push(
        get('posts', 'p-evt').then(p => {
          seen.push({ stores, visible: Boolean(p) });
        }),
      );
    };
    window.addEventListener(CHANGE_EVENT, listener);
    try {
      await tx(['posts', 'comments'], 'readwrite', async t => {
        await put('posts', post('p-evt', 'u-evt', 1), t);
      });
      await Promise.all(pending);
    } finally {
      window.removeEventListener(CHANGE_EVENT, listener);
    }
    expect(seen).toEqual([{ stores: ['posts', 'comments'], visible: true }]);
  });

  it('does not emit for read-only transactions or failed writes', async () => {
    let events = 0;
    const listener = () => {
      events += 1;
    };
    window.addEventListener(CHANGE_EVENT, listener);
    try {
      await getAll('posts');
      await count('posts');
      await expect(
        tx(['posts'], 'readwrite', async t => {
          await put('posts', post('p-fail', 'u-fail', 2), t);
          throw new Error('boom');
        }),
      ).rejects.toThrow('boom');
    } finally {
      window.removeEventListener(CHANGE_EVENT, listener);
    }
    expect(events).toBe(0);
    expect(await get('posts', 'p-fail')).toBeUndefined();
  });

  it('queries and counts by index, and deletes', async () => {
    await put('posts', post('p-a1', 'u-idx', 10));
    await put('posts', post('p-a2', 'u-idx', 11));
    await put('posts', post('p-b1', 'u-other', 12));
    const mine = await getAllByIndex('posts', 'authorId', 'u-idx');
    expect(mine.map(p => p.id).sort()).toEqual(['p-a1', 'p-a2']);
    expect(await countByIndex('posts', 'authorId', 'u-idx')).toBe(2);
    await del('posts', 'p-a1');
    expect(await countByIndex('posts', 'authorId', 'u-idx')).toBe(1);
  });

  it('keeps user emails unique', async () => {
    const user = {
      id: 'u-unique-1',
      firstName: 'A',
      lastName: 'B',
      email: 'same@test.funglr',
      salt: 's',
      passwordHash: 'h',
      createdAt: 1,
    };
    await put('users', user);
    await expect(put('users', { ...user, id: 'u-unique-2' })).rejects.toThrow();
  });
});
