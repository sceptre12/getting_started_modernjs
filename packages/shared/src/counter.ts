import { useSyncExternalStore } from 'react';

// Skeleton of @funglr/shared: one module-level counter. The probe page (src/routes/.__probe/page.tsx) renders
// two remotes that read it; both show the same value only when `@funglr/shared`, `react` and `react-dom` are
// single instances. The singleton e2e probe spec is no longer in the tree.
let value = 0;
const listeners = new Set<() => void>();

/** Identifies the loaded copy of this module: two copies would show two ids. */
export const SHARED_INSTANCE_ID = Math.random().toString(36).slice(2);

export function getCounter(): number {
  return value;
}

export function incrementCounter(): number {
  value += 1;
  listeners.forEach(listener => listener());
  return value;
}

export function subscribeCounter(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCounter(): number {
  return useSyncExternalStore(subscribeCounter, getCounter);
}
