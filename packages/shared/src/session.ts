import { getTabBus } from './events';

export const SESSION_KEY = 'funglr.session';

export function getSessionUserId(): string | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as { userId?: unknown };
    return typeof parsed.userId === 'string' ? parsed.userId : null;
  } catch {
    return null;
  }
}

export function setSession(userId: string): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ userId }));
  getTabBus().emitSession({ userId });
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
  getTabBus().emitSession({ userId: null });
}
