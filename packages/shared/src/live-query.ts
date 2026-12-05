// useLiveQuery (EV-4): subscribe first, then read; every run carries a
// sequence number and only the latest run's result is applied.
import { useEffect, useRef, useState } from 'react';
import type { StoreName } from './constants';
import { subscribe } from './events';

export function useLiveQuery<T>(
  stores: readonly StoreName[],
  query: () => Promise<T>,
  deps: readonly unknown[] = [],
): T | undefined {
  const [value, setValue] = useState<T | undefined>(undefined);
  const queryRef = useRef(query);
  queryRef.current = query;
  const storesKey = stores.join(',');
  const depsKey = JSON.stringify(deps);

  useEffect(() => {
    let active = true;
    let latest = 0;
    const run = () => {
      latest += 1;
      const mine = latest;
      queryRef.current().then(
        result => {
          if (active && mine === latest) {
            setValue(result);
          }
        },
        () => undefined,
      );
    };
    const unsubscribe = subscribe(storesKey.split(',') as StoreName[], run);
    run();
    return () => {
      active = false;
      unsubscribe();
    };
  }, [storesKey, depsKey]);

  return value;
}
