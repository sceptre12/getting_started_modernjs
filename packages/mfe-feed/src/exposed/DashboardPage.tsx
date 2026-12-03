import { lazy } from 'react';
import { RemoteBoundary } from '@funglr/contract';
import { Stub } from '../stub';

const ComposeBar = lazy(() => import('funglr_compose/ComposeBar'));
const PostList = lazy(() => import('funglr_posts/PostList'));

// Stub: also mounts the compose and posts remotes (feed -> compose, feed -> posts).
export default function DashboardPage() {
  return (
    <>
      <Stub name="funglr_feed/DashboardPage" />
      <RemoteBoundary>
        <ComposeBar />
      </RemoteBoundary>
      <RemoteBoundary>
        <PostList items={[]} />
      </RemoteBoundary>
    </>
  );
}
