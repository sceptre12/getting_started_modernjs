import { describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import {
  CHANGE_EVENT,
  SESSION_KEY,
  endSession,
  getSession,
  startSession,
  useSession,
  type ChangeTopic,
} from '../src';

function Who() {
  const session = useSession();
  return <p>{session ? `user=${session.userId}` : 'logged out'}</p>;
}

describe('session', () => {
  it('starts and ends, in localStorage, emitting session changes', () => {
    const topics: ChangeTopic[][] = [];
    const listener = (e: Event) =>
      topics.push((e as CustomEvent<{ stores: ChangeTopic[] }>).detail.stores);
    window.addEventListener(CHANGE_EVENT, listener);
    try {
      expect(getSession()).toBeNull();
      startSession('u-1');
      expect(getSession()?.userId).toBe('u-1');
      expect(
        JSON.parse(window.localStorage.getItem(SESSION_KEY) ?? '{}').userId,
      ).toBe('u-1');
      endSession();
      expect(getSession()).toBeNull();
      expect(window.localStorage.getItem(SESSION_KEY)).toBeNull();
    } finally {
      window.removeEventListener(CHANGE_EVENT, listener);
    }
    expect(topics).toEqual([['session'], ['session']]);
  });

  it('ignores a malformed stored session', () => {
    window.localStorage.setItem(SESSION_KEY, '{not json');
    expect(getSession()).toBeNull();
    window.localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: '' }));
    expect(getSession()).toBeNull();
    window.localStorage.removeItem(SESSION_KEY);
  });

  it('useSession re-renders on login and logout', () => {
    render(<Who />);
    expect(screen.getByText('logged out')).toBeTruthy();
    act(() => {
      startSession('u-2');
    });
    expect(screen.getByText('user=u-2')).toBeTruthy();
    act(() => {
      endSession();
    });
    expect(screen.getByText('logged out')).toBeTruthy();
  });
});
