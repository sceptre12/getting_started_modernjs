import { lazy } from 'react';
import { RemoteBoundary } from '@funglr/contract';

const PostPage = lazy(() => import('funglr_posts/PostPage'));

export default function PostPostIdRoute() {
  return (
    <RemoteBoundary>
      <PostPage />
    </RemoteBoundary>
  );
}
