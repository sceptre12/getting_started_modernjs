import { useLocation, useParams } from '@modern-js/runtime/router';
import { getPost, useLiveQuery, useSession } from '@funglr/shared';

import PostCard from './PostCard';

const POST_PATH = /^\/post\/([^/]+)/;

// The post id comes from the route param; a path match covers a host that
// mounts this module on a wider route.
function usePostId(): string | undefined {
  const params = useParams();
  const location = useLocation();
  if (params.postId) {
    return params.postId;
  }
  const match = POST_PATH.exec(location.pathname);
  return match && match[1] ? decodeURIComponent(match[1]) : undefined;
}

// `/post/:postId` (contracts/routes.md): one expanded card, or an in-place
// `Post not found` (RT-7, AN-9). The id is never put into markup.
export default function App() {
  const postId = usePostId();
  const session = useSession();
  const exists = useLiveQuery(
    ['posts'],
    async () => (postId ? (await getPost(postId)) !== undefined : false),
    [postId],
  );

  if (!postId) {
    return null;
  }
  if (session === null) {
    return <p>Start a demo session from the index page</p>;
  }
  if (exists === undefined) {
    return null;
  }
  if (!exists) {
    return <p role="alert">Post not found</p>;
  }
  return (
    <section aria-label="post MFE">
      <PostCard postId={postId} expanded />
    </section>
  );
}
