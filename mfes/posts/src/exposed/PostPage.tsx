import { useParams } from '@modern-js/runtime/router';
import { PostCardView } from '../PostCardView';

export default function PostPage() {
  const { postId } = useParams();
  if (!postId) {
    return null;
  }
  return <PostCardView postId={postId} expanded />;
}
