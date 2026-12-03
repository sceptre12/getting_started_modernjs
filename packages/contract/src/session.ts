// The session lives in localStorage (not IndexedDB) so the shell's guard can
// read it synchronously on first render.
import { useMemo, useSyncExternalStore } from 'react';
import { SESSION_KEY } from './keys';
import { emitChange, onChange } from './events';
import type { Session } from './types';

function parse(raw: string | null): Session | null {
  if (!raw) {
    return null;
  }
  try {
    const value = JSON.parse(raw) as Partial<Session>;
    return typeof value.userId === 'string' && value.userId
      ? { userId: value.userId, startedAt: Number(value.startedAt) || 0 }
      : null;
  } catch {
    return null;
  }
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

/** The current session, read synchronously. */
export function getSession(): Session | null {
  return parse(readRaw());
}

/** Log `userId` in. Emits a `session` change. */
export function startSession(userId: string): Session {
  const session: Session = { userId, startedAt: Date.now() };
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  emitChange(['session']);
  return session;
}

/** Log out. Emits a `session` change. */
export function endSession(): void {
  window.localStorage.removeItem(SESSION_KEY);
  emitChange(['session']);
}

function subscribe(cb: () => void): () => void {
  const offChange = onChange(['session'], cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === SESSION_KEY) {
      cb();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    offChange();
    window.removeEventListener('storage', onStorage);
  };
}

/** The current session; re-renders on login, logout and changes from other tabs. */
export function useSession(): Session | null {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  return useMemo(() => parse(raw), [raw]);
}
