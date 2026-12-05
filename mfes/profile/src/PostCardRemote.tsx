import { Component, lazy, Suspense } from 'react';
import type { ReactNode } from 'react';

// The one place that names the `mfe_post` remote (MF-4, MF-6). Unit tests
// mock this module, which is the boundary to the post remote.
const RemotePostCard = lazy(() => import('mfe_post/PostCard'));

export interface PostCardRemoteProps {
  postId: string;
  rebloggedByUserId?: string;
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

export default function PostCardRemote({
  postId,
  rebloggedByUserId,
}: PostCardRemoteProps) {
  return (
    <LoadBoundary>
      <Suspense fallback={null}>
        <RemotePostCard postId={postId} rebloggedByUserId={rebloggedByUserId} />
      </Suspense>
    </LoadBoundary>
  );
}
