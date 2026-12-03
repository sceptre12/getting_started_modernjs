import { lazy } from 'react';
import type { ComponentType } from 'react';
import { loadRemote } from '@module-federation/enhanced/runtime';

/** Loads `<remote>/<Module>` from the remote's own build at runtime; the remote entry URL comes from the page port. */
export function lazyRemote(id: string) {
  return lazy(async () => {
    const loaded = await loadRemote<{ default: ComponentType }>(id);
    if (!loaded) {
      throw new Error(`remote module ${id} did not load`);
    }
    return loaded;
  });
}
