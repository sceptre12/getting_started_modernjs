import { useId, useState } from 'react';
import {
  deletePost,
  setLike,
  setReblog,
  useLiveQuery,
  useSession,
} from '@funglr/shared';
import type { PostCardProps } from '@funglr/shared';

import { fullName, loadCardData } from './cardData';
import CommentsSection from './CommentsRemote';
import { useFileUrl } from './useFileUrl';

export type { PostCardProps };

const CARD_STORES = ['posts', 'users', 'likes', 'reblogs'] as const;

export default function PostCard({
  postId,
  rebloggedByUserId,
  expanded,
}: PostCardProps) {
  const headingId = useId();
  const session = useSession();
  const viewerId = session ? session.userId : null;
  const [failed, setFailed] = useState(false);

  const data = useLiveQuery(
    CARD_STORES,
    () => loadCardData(postId, viewerId, rebloggedByUserId),
    [postId, viewerId, rebloggedByUserId],
  );
  const post = data ? data.post : undefined;
  const fileUrl = useFileUrl(
    post && post.file ? post.file.data : undefined,
    post && post.file ? `${post.id}:${post.file.name}:${post.file.size}` : '',
  );

  if (!data || !post) {
    return null;
  }

  const isAuthor = viewerId !== null && viewerId === post.authorId;
  const canReblog = viewerId !== null && !isAuthor;

  const run = (action: () => Promise<void>) => {
    setFailed(false);
    action().catch(() => setFailed(true));
  };

  return (
    <article aria-labelledby={headingId}>
      {rebloggedByUserId ? (
        <p>{`Reblogged by ${fullName(data.reblogger)}`}</p>
      ) : null}
      <h2 id={headingId}>{post.title}</h2>
      <p>{`Source ${fullName(data.author)}`}</p>
      <h3>{post.subject}</h3>
      {post.body ? <p>{post.body}</p> : null}
      {post.kind === 'image' && post.file ? (
        <img src={fileUrl} alt={post.title} />
      ) : null}
      {post.kind === 'audio' && post.file ? (
        <audio controls src={fileUrl} />
      ) : null}
      <p>{`${data.notes} notes`}</p>
      {viewerId !== null ? (
        <div>
          <button
            type="button"
            aria-pressed={data.likedByViewer}
            onClick={() =>
              run(() => setLike(postId, viewerId, !data.likedByViewer))
            }
          >
            Like
          </button>
          {canReblog ? (
            <button
              type="button"
              aria-pressed={data.rebloggedByViewer}
              onClick={() =>
                run(() => setReblog(postId, viewerId, !data.rebloggedByViewer))
              }
            >
              Reblog
            </button>
          ) : null}
          {isAuthor ? (
            <button
              type="button"
              onClick={() => run(() => deletePost(postId, viewerId))}
            >
              Delete post
            </button>
          ) : null}
        </div>
      ) : null}
      {failed ? <p role="alert">That action could not be completed</p> : null}
      <CommentsSection postId={postId} expanded={expanded} />
    </article>
  );
}
