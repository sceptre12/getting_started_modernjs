import { lazy, Suspense } from 'react';
import type { PostCardProps } from '@funglr/shared';

import RemoteBoundary from './RemoteBoundary';

// The one place that names the `mfe_post` remote (MF-4, MF-6). Unit tests
// mock this module, which is the boundary to the post remote.
const RemotePostCard = lazy(() => import('mfe_post/PostCard'));

export default function PostCardRemote({
  postId,
  rebloggedByUserId,
}: PostCardProps) {
  return (
    <RemoteBoundary>
      <Suspense fallback={null}>
        <RemotePostCard postId={postId} rebloggedByUserId={rebloggedByUserId} />
      </Suspense>
    </RemoteBoundary>
  );
}
