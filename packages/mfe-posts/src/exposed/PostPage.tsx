import { useParams } from '@modern-js/runtime/router';
import { get, useLiveQuery, useSession } from '@funglr/contract';
import PostCard from './PostCard';

// /post/:postId (34): one card with every comment open and every action.
export default function PostPage() {
  const { postId = '' } = useParams();
  const session = useSession();
  const found = useLiveQuery(
    ['posts'],
    async () => ({ post: await get('posts', postId) }),
    [postId],
  );

  if (!session) {
    return <p>Sign in required</p>;
  }
  if (!found) {
    return <p>Loading...</p>;
  }
  if (!found.post) {
    return <p>Post not found</p>;
  }
  return (
    <PostCard item={{ post: found.post, at: found.post.createdAt }} expanded />
  );
}
