import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  SESSION_KEY,
  clearSession,
  getSession,
  setSession,
  subscribeSession,
  useSession,
} from './index';

describe('session (ST-4, ST-9, ST-10)', () => {
  it('is null when absent and reads what setSession wrote', () => {
    expect(getSession()).toBeNull();
    setSession('u1');
    expect(localStorage.getItem(SESSION_KEY)).toBe('{"userId":"u1"}');
    expect(getSession()).toEqual({ userId: 'u1' });
    clearSession();
    expect(getSession()).toBeNull();
  });

  it('returns null on malformed JSON or a non-string userId', () => {
    [
      '{not json',
      '[]',
      'null',
      '{"userId":5}',
      '{"userId":null}',
      '{}',
      '"x"',
    ].forEach(raw => {
      localStorage.setItem(SESSION_KEY, raw);
      expect(getSession()).toBeNull();
    });
  });

  it('tells a subscriber Session | null on each change until it unsubscribes', () => {
    const seen: unknown[] = [];
    const unsubscribe = subscribeSession(session => seen.push(session));
    setSession('u2');
    clearSession();
    unsubscribe();
    setSession('u3');
    expect(seen).toEqual([{ userId: 'u2' }, null]);
  });

  it('updates useSession without a reload', () => {
    const { result } = renderHook(() => useSession());
    expect(result.current).toBeNull();
    act(() => setSession('u4'));
    expect(result.current).toEqual({ userId: 'u4' });
    act(() => clearSession());
    expect(result.current).toBeNull();
  });

  it('reads the existing session at mount', () => {
    setSession('u5');
    const { result } = renderHook(() => useSession());
    expect(result.current).toEqual({ userId: 'u5' });
  });
});
