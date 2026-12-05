import { Component, Suspense, lazy } from 'react';
import type { ComponentType, ErrorInfo, ReactNode } from 'react';
import { useLocation } from '@modern-js/runtime/router';
import { remoteLoaders } from '../remote-loaders';
import type { RemoteName } from '../route-table';

export const REMOTE_FAILED_TEXT = 'This section failed to load';

// Keyed by the loader function, so each loader is wrapped in lazy() once.
const lazyRemotes = new WeakMap<object, ComponentType>();

function lazyRemote(name: RemoteName): ComponentType {
  const load = remoteLoaders[name];
  let component = lazyRemotes.get(load);
  if (component === undefined) {
    component = lazy(() =>
      load().catch((error: unknown) => {
        console.error(`Remote ${name} failed to load`, error);
        throw error;
      }),
    );
    lazyRemotes.set(load, component);
  }
  return component;
}

interface BoundaryProps {
  remote: RemoteName;
  children: ReactNode;
}

class RemoteBoundary extends Component<BoundaryProps, { failed: boolean }> {
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  state: { failed: boolean } = { failed: false };

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(
      `Remote ${this.props.remote} failed to render`,
      error,
      info.componentStack,
    );
  }

  render(): ReactNode {
    if (this.state.failed) {
      return <p role="alert">{REMOTE_FAILED_TEXT}</p>;
    }
    return this.props.children;
  }
}

// A remote's failure shows in place; the rest of the shell keeps working (RT-6).
export function RemoteRoute({ remote }: { remote: RemoteName }) {
  const Remote = lazyRemote(remote);
  const { pathname } = useLocation();
  // Keyed by remote and path, so a failure resets when the user navigates.
  return (
    <RemoteBoundary key={`${remote}:${pathname}`} remote={remote}>
      <Suspense fallback={<p>Loading</p>}>
        <Remote />
      </Suspense>
    </RemoteBoundary>
  );
}
