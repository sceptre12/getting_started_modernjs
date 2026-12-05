import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeTextPost, makeUser } from './test-helpers';
import { listPosts, useLiveQuery } from './index';

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(_resolve => {
    resolve = _resolve;
  });
  return { promise, resolve };
}

describe('useLiveQuery (EV-4)', () => {
  it('re-reads after a committed write to a watched store', async () => {
    const author = await makeUser();
    const { result } = renderHook(() => useLiveQuery(['posts'], listPosts));
    await waitFor(() => expect(result.current).toEqual([]));
    await act(async () => {
      await makeTextPost(author);
    });
    await waitFor(() =>
      expect(result.current?.length).toBe(1),
    );
  });

  it('applies only the latest result: a slow query followed by a fast one', async () => {
    const slow = deferred<string>();
    const fast = deferred<string>();
    const queries = [() => slow.promise, () => fast.promise];
    let call = 0;
    const query = () => queries[Math.min(call++, queries.length - 1)]();
    const author = await makeUser();
    const { result } = renderHook(() => useLiveQuery(['posts'], query));
    await waitFor(() => expect(call).toBe(1));
    await act(async () => {
      await makeTextPost(author); // second run starts on the event
    });
    await waitFor(() => expect(call).toBe(2));
    await act(async () => {
      fast.resolve('fast');
    });
    await waitFor(() => expect(result.current).toBe('fast'));
    await act(async () => {
      slow.resolve('slow');
    });
    expect(result.current).toBe('fast');
  });

  it('ignores changes to stores it does not watch', async () => {
    const author = await makeUser();
    let runs = 0;
    renderHook(() =>
      useLiveQuery(['comments'], async () => {
        runs += 1;
        return runs;
      }),
    );
    await waitFor(() => expect(runs).toBe(1));
    await act(async () => {
      await makeTextPost(author);
    });
    expect(runs).toBe(1);
  });
});
