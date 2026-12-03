import { useEffect, useRef, useState } from 'react';
import { onChange } from './events';
import type { StoreName } from './types';

/** Loads with `loader` and reloads whenever a listed store changes. `deps` re-run it for changed inputs. */
export function useStore<T>(
  stores: StoreName[],
  loader: () => Promise<T>,
  deps: readonly unknown[] = [],
): T | undefined {
  const [value, setValue] = useState<T | undefined>(undefined);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const key = stores.join(',');

  useEffect(() => {
    let alive = true;
    let seq = 0;
    const load = () => {
      seq += 1;
      const mine = seq;
      loaderRef
        .current()
        .then(next => {
          if (alive && mine === seq) {
            setValue(next);
          }
        })
        .catch(() => {
          // a failed reload keeps the last good value
        });
    };
    load();
    const off = onChange(key.split(',') as StoreName[], load);
    return () => {
      alive = false;
      off();
    };
  }, [key, ...deps]);

  return value;
}
