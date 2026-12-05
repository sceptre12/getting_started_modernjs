// The session is one localStorage key (ST-4, ST-9, ST-10).
import { useEffect, useState } from 'react';
import { SESSION_KEY } from './constants';
import { emitSessionChanged, onSessionChanged } from './events';
import type { Session } from './types';

export function getSession(): Session | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (raw === null) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed !== null &&
      typeof parsed === 'object' &&
      typeof (parsed as { userId?: unknown }).userId === 'string'
    ) {
      return { userId: (parsed as { userId: string }).userId };
    }
  } catch {
    // malformed JSON counts as logged out
  }
  return null;
}

export function setSession(userId: string): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ userId }));
  emitSessionChanged({ userId });
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
  emitSessionChanged({ userId: null });
}

export function subscribeSession(
  listener: (session: Session | null) => void,
): () => void {
  return onSessionChanged(() => listener(getSession()));
}

export function useSession(): Session | null {
  const [session, setValue] = useState<Session | null>(getSession);
  useEffect(() => {
    setValue(getSession());
    return subscribeSession(setValue);
  }, []);
  return session;
}
