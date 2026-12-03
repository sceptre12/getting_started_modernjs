import {
  Component,
  Suspense,
  useEffect,
  useRef,
  useState,
  type DependencyList,
  type ReactNode,
} from 'react';
import { onChange } from './events';
import { get } from './db';
import type { ChangeTopic } from './types';

function sameDeps(a: DependencyList, b: DependencyList): boolean {
  return a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
}

/** A number that changes whenever `deps` changes (shallow, like a hook's deps). */
function useDepsVersion(deps: DependencyList): number {
  const ref = useRef({ deps, version: 0 });
  if (!sameDeps(ref.current.deps, deps)) {
    ref.current = { deps, version: ref.current.version + 1 };
  }
  return ref.current.version;
}

/**
 * Runs `query` and re-runs it whenever a change names one of `stores` (in
 * this page or another tab) or `deps` change. `undefined` until the first
 * result for the current `stores` and `deps`: after a deps change (for example
 * /user/a -> /user/b) it never returns the previous deps' value. A re-run
 * caused by a store change keeps the current value until the new one arrives.
 * A failed query is thrown during render (an error boundary shows it).
 */
export function useLiveQuery<T>(
  stores: ChangeTopic[],
  query: () => Promise<T>,
  deps: DependencyList,
): T | undefined {
  const [state, setState] = useState<{
    key?: string;
    value?: T;
    error?: unknown;
  }>({});
  const [tick, setTick] = useState(0);
  const queryRef = useRef(query);
  queryRef.current = query;
  const storesKey = [...stores].sort().join(',');
  const depsVersion = useDepsVersion(deps);
  // Results are tagged with the stores and deps they were computed for.
  const key = `${storesKey}#${depsVersion}`;

  useEffect(
    () =>
      onChange(storesKey.split(',') as ChangeTopic[], () =>
        setTick(t => t + 1),
      ),
    [storesKey],
  );

  useEffect(() => {
    let live = true;
    queryRef.current().then(
      value => {
        if (live) {
          setState({ key, value });
        }
      },
      error => {
        if (live) {
          setState({ key, error: error ?? new Error('query failed') });
        }
      },
    );
    return () => {
      live = false;
    };
  }, [key, tick]);

  if (state.key !== key) {
    return undefined;
  }
  if (state.error !== undefined) {
    throw state.error;
  }
  return state.value;
}

/** Text shown when a remote module (or anything under the boundary) fails. */
export const REMOTE_FAILED_TEXT = 'This part of Funglr failed to load';

interface BoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  static getDerivedStateFromError() {
    return { failed: true };
  }

  state: { failed: boolean } = { failed: false };

  componentDidCatch(error: unknown) {
    console.error('[funglr] remote module failed', error);
  }

  render() {
    if (this.state.failed) {
      return <p role="alert">{REMOTE_FAILED_TEXT}</p>;
    }
    return this.props.children;
  }
}

/** Suspense plus an error boundary around a lazily loaded remote module. */
export function RemoteBoundary({ children, fallback = null }: BoundaryProps) {
  return (
    <ErrorBoundary>
      <Suspense fallback={fallback}>{children}</Suspense>
    </ErrorBoundary>
  );
}

/** An object URL for a stored file, revoked on unmount or when `fileId` changes. */
export function useObjectUrl(fileId: string | undefined): string | undefined {
  const [url, setUrl] = useState<string | undefined>(undefined);
  useEffect(() => {
    if (!fileId) {
      setUrl(undefined);
      return undefined;
    }
    let live = true;
    let made: string | undefined;
    get('files', fileId).then(
      file => {
        if (live && file) {
          made = window.URL.createObjectURL(
            new Blob([file.data], { type: file.mime }),
          );
          setUrl(made);
        }
      },
      () => {
        if (live) {
          setUrl(undefined);
        }
      },
    );
    return () => {
      live = false;
      if (made) {
        window.URL.revokeObjectURL(made);
      }
    };
  }, [fileId]);
  return url;
}
