import { lazy } from 'react';
import { useParams } from '@modern-js/runtime/router';
import { RemoteBoundary } from '@funglr/contract';
import { Stub } from '../stub';

const PostList = lazy(() => import('funglr_posts/PostList'));

// Stub: also mounts the posts remote (people -> posts edge).
export default function ProfilePage() {
  const { userId = '' } = useParams();
  return (
    <>
      <Stub name="funglr_people/ProfilePage" detail={`userId=${userId}`} />
      <RemoteBoundary>
        <PostList items={[]} />
      </RemoteBoundary>
    </>
  );
}
