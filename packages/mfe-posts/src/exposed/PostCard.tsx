import { lazy } from 'react';
import { Link } from '@modern-js/runtime/router';
import {
  RemoteBoundary,
  countByIndex,
  get,
  likeId,
  reblogId,
  useLiveQuery,
  useObjectUrl,
  useSession,
  type PostCardProps,
} from '@funglr/contract';
import {
  deletePost,
  fullName,
  notesText,
  toggleLike,
  toggleReblog,
} from '../lib/post-actions';

const CommentThread = lazy(() => import('funglr_comments/CommentThread'));

export default function PostCard({ item, expanded = false }: PostCardProps) {
  const { post, rebloggedBy } = item;
  const session = useSession();
  const userId = session?.userId;
  const fileUrl = useObjectUrl(post.fileId);

  const data = useLiveQuery(
    ['users', 'likes', 'reblogs'],
    async () => {
      const [author, likes, reblogs, myLike, myReblog] = await Promise.all([
        get('users', post.authorId),
        countByIndex('likes', 'postId', post.id),
        countByIndex('reblogs', 'postId', post.id),
        userId ? get('likes', likeId(post.id, userId)) : undefined,
        userId ? get('reblogs', reblogId(post.id, userId)) : undefined,
      ]);
      return {
        author,
        likes,
        reblogs,
        liked: Boolean(myLike),
        reblogged: Boolean(myReblog),
      };
    },
    [post.id, post.authorId, userId],
  );

  if (!data) {
    return null;
  }

  const isAuthor = userId === post.authorId;

  return (
    <article>
      {rebloggedBy ? <p>Reblogged by {fullName(rebloggedBy)}</p> : null}
      <h2>
        <Link to={`/post/${post.id}`}>{post.title}</Link>
      </h2>
      <p>Source {data.author ? fullName(data.author) : 'unknown'}</p>
      <p>{post.subject}</p>
      {post.body ? <p>{post.body}</p> : null}
      {post.kind === 'image' && fileUrl ? (
        <img src={fileUrl} alt={post.title} />
      ) : null}
      {post.kind === 'audio' && fileUrl ? (
        <audio controls src={fileUrl} />
      ) : null}
      <p>{notesText(data.likes, data.reblogs)}</p>
      {userId ? (
        <div>
          <button
            type="button"
            aria-pressed={data.liked}
            onClick={() => {
              toggleLike(post.id, userId);
            }}
          >
            Like
          </button>
          {isAuthor ? null : (
            <button
              type="button"
              aria-pressed={data.reblogged}
              onClick={() => {
                toggleReblog(post.id, userId);
              }}
            >
              Reblog
            </button>
          )}
          {isAuthor ? (
            <button
              type="button"
              onClick={() => {
                deletePost(post.id, userId);
              }}
            >
              Delete post
            </button>
          ) : null}
        </div>
      ) : null}
      <RemoteBoundary>
        <CommentThread
          postId={post.id}
          postAuthorId={post.authorId}
          expanded={expanded}
        />
      </RemoteBoundary>
    </article>
  );
}
