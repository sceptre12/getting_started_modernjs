import { Component, lazy, Suspense } from 'react';
import type { ReactNode } from 'react';

// The one place that names the `mfe_comments` remote (MF-4, MF-6). Unit tests
// mock this module, which is the boundary to the comments remote.
const RemoteComments = lazy(() => import('mfe_comments/Comments'));

export interface CommentsSectionProps {
  postId: string;
  expanded?: boolean;
}

interface BoundaryState {
  failed: boolean;
}

// RT-6 / AN-5: a remote that fails to load shows an in-place message.
class LoadBoundary extends Component<{ children: ReactNode }, BoundaryState> {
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

export default function CommentsSection({
  postId,
  expanded,
}: CommentsSectionProps) {
  return (
    <LoadBoundary>
      <Suspense fallback={null}>
        <RemoteComments postId={postId} expanded={expanded} />
      </Suspense>
    </LoadBoundary>
  );
}
