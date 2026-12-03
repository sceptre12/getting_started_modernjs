import {
  getPost,
  getSessionUserId,
  getUser,
  isLiked,
  toggleLike,
  useStore,
} from '@funglr/shared';

/** Stub of mfe_posts/PostCard: a card with a working "Like" (tests 33 and 35 in standalone). */
export default function PostCard(props: {
  postId: string;
  rebloggedBy?: string;
}) {
  const userId = getSessionUserId();
  const liked = useStore(
    ['likes'],
    () => (userId ? isLiked(props.postId, userId) : Promise.resolve(false)),
    [props.postId, userId],
  );
  const post = useStore(
    ['posts'],
    () => getPost(props.postId).then(found => found ?? null),
    [props.postId],
  );
  const rebloggerId = props.rebloggedBy;
  const reblogger = useStore(
    ['users'],
    () =>
      rebloggerId
        ? getUser(rebloggerId).then(found => found ?? null)
        : Promise.resolve(null),
    [rebloggerId],
  );
  return (
    <article
      data-stub="mfe_posts/PostCard"
      data-postid={String(props.postId ?? '')}
      data-rebloggedby={String(props.rebloggedBy ?? '')}
    >
      <h2>{post ? post.title : ''}</h2>
      {rebloggerId && reblogger ? (
        <p>{`Reblogged by ${reblogger.firstName} ${reblogger.lastName}`}</p>
      ) : null}
      <button
        type="button"
        aria-pressed={liked === true}
        onClick={() => {
          if (userId) {
            toggleLike(props.postId, userId).catch(() => undefined);
          }
        }}
      >
        Like
      </button>
    </article>
  );
}
