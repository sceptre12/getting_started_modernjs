// The only place that dispatches or listens for the funglr events
// (contracts/events.md EV-1 to EV-3).
import { DATA_CHANGED_EVENT, SESSION_CHANGED_EVENT } from './constants';
import type { StoreName } from './constants';
import type { DataChangedDetail, SessionChangedDetail } from './types';

export function emitDataChanged(detail: DataChangedDetail): void {
  window.dispatchEvent(new CustomEvent(DATA_CHANGED_EVENT, { detail }));
}

export function emitSessionChanged(detail: SessionChangedDetail): void {
  window.dispatchEvent(new CustomEvent(SESSION_CHANGED_EVENT, { detail }));
}

export function onSessionChanged(
  listener: (detail: SessionChangedDetail) => void,
): () => void {
  const handler = (event: Event) => {
    listener((event as CustomEvent<SessionChangedDetail>).detail);
  };
  window.addEventListener(SESSION_CHANGED_EVENT, handler);
  return () => window.removeEventListener(SESSION_CHANGED_EVENT, handler);
}

// Calls `listener` after each committed change to one of `stores`.
export function subscribe(
  stores: readonly StoreName[],
  listener: (detail: DataChangedDetail) => void,
): () => void {
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<DataChangedDetail>).detail;
    if (detail && stores.indexOf(detail.store) !== -1) {
      listener(detail);
    }
  };
  window.addEventListener(DATA_CHANGED_EVENT, handler);
  return () => window.removeEventListener(DATA_CHANGED_EVENT, handler);
}
