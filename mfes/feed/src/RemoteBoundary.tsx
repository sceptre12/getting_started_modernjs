import { Component } from 'react';
import type { ReactNode } from 'react';

interface BoundaryState {
  failed: boolean;
}

// RT-6 / AN-5: a remote that fails to load shows an in-place message.
export default class RemoteBoundary extends Component<
  { children: ReactNode },
  BoundaryState
> {
  static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }

  state: BoundaryState = { failed: false };

  render(): ReactNode {
    if (this.state.failed) {
      return <p role="alert">This section failed to load</p>;
    }
    return this.props.children;
  }
}
