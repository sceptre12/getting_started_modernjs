import {
  getSessionUserId,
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
  return (
    <article
      data-stub="mfe_posts/PostCard"
      data-postid={String(props.postId ?? '')}
      data-rebloggedby={String(props.rebloggedBy ?? '')}
    >
      <h2>{props.postId}</h2>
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
