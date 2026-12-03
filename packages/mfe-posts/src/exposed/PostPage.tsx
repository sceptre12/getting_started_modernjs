import { lazy } from 'react';
import { useParams } from '@modern-js/runtime/router';
import { RemoteBoundary } from '@funglr/contract';
import { Stub } from '../stub';

const CommentThread = lazy(() => import('funglr_comments/CommentThread'));

// Stub: also mounts the comments remote, so the posts -> comments edge is
// exercised from the foundation on.
export default function PostPage() {
  const { postId = '' } = useParams();
  return (
    <>
      <Stub name="funglr_posts/PostPage" detail={`postId=${postId}`} />
      <RemoteBoundary>
        <CommentThread postId={postId} postAuthorId="" expanded />
      </RemoteBoundary>
    </>
  );
}
