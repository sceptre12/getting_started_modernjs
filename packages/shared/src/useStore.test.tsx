import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emitChange } from './events';
import { useStore } from './useStore';

afterEach(() => {
  vi.restoreAllMocks();
});

const flush = () => act(async () => undefined);

describe('useStore', () => {
  it('loads on mount and exposes the loaded value', async () => {
    const loader = vi.fn(async () => 'one');
    const { result } = renderHook(() => useStore(['posts'], loader));
    expect(result.current).toBeUndefined();
    await flush();
    expect(result.current).toBe('one');
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it.each([['posts'], ['comments'], ['follows']] as const)(
    'reloads when listed store %s changes and ignores others',
    async store => {
      let n = 0;
      const loader = vi.fn(async () => (n += 1));
      const { result } = renderHook(() =>
        useStore(['posts', 'comments', 'follows'], loader),
      );
      await flush();
      act(() => emitChange({ store: 'users', op: 'put', id: 'u' }));
      await flush();
      expect(result.current).toBe(1);
      act(() => emitChange({ store, op: 'put', id: 'x' }));
      await flush();
      expect(result.current).toBe(2);
    },
  );

  it('uses the latest loader without resubscribing', async () => {
    const { result, rerender } = renderHook(
      ({ tag }: { tag: string }) => useStore(['posts'], async () => tag),
      { initialProps: { tag: 'a' } },
    );
    await flush();
    rerender({ tag: 'b' });
    act(() => emitChange({ store: 'posts', op: 'put', id: 'x' }));
    await flush();
    expect(result.current).toBe('b');
  });

  it('reloads when deps change and drops a stale load that resolves late', async () => {
    const resolvers: Array<(v: string) => void> = [];
    const loader = vi.fn(
      () => new Promise<string>(resolve => resolvers.push(resolve)),
    );
    const { result, rerender } = renderHook(
      ({ dep }: { dep: number }) => useStore(['posts'], loader, [dep]),
      { initialProps: { dep: 1 } },
    );
    rerender({ dep: 2 });
    expect(loader).toHaveBeenCalledTimes(2);
    await act(async () => resolvers[1]('second'));
    await act(async () => resolvers[0]('first-stale'));
    expect(result.current).toBe('second');
  });

  it('does not reload for the same deps and stops listening after unmount', async () => {
    const loader = vi.fn(async () => 1);
    const { rerender, unmount } = renderHook(() =>
      useStore(['posts'], loader, [1]),
    );
    await flush();
    rerender();
    await flush();
    expect(loader).toHaveBeenCalledTimes(1);
    unmount();
    act(() => emitChange({ store: 'posts', op: 'put', id: 'x' }));
    await flush();
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('latest-wins: an older load that resolves after a newer reload is dropped', async () => {
    const resolvers: Array<(v: string) => void> = [];
    const loader = vi.fn(
      () => new Promise<string>(resolve => resolvers.push(resolve)),
    );
    const { result } = renderHook(() => useStore(['posts'], loader));
    act(() => emitChange({ store: 'posts', op: 'put', id: 'x' }));
    expect(loader).toHaveBeenCalledTimes(2);
    await act(async () => resolvers[1]('newer'));
    await act(async () => resolvers[0]('older'));
    expect(result.current).toBe('newer');
  });

  it('keeps the last value and does not leak an unhandled rejection when a reload fails', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    let n = 0;
    const loader = vi.fn(async () => {
      n += 1;
      if (n === 2) {
        throw new Error('load failed');
      }
      return n;
    });
    const { result } = renderHook(() => useStore(['posts'], loader));
    await flush();
    act(() => emitChange({ store: 'posts', op: 'put', id: 'x' }));
    await flush();
    await new Promise(resolve => {
      setTimeout(resolve, 0);
    });
    process.off('unhandledRejection', unhandled);
    expect(result.current).toBe(1);
    expect(unhandled).not.toHaveBeenCalled();
  });
});
