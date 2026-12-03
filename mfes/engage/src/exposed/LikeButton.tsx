import { isLiked, toggleLike, useStore } from '@funglr/shared';
import { ToggleButton } from '../components/ToggleButton';
import { useSessionUserId } from '../hooks/useSessionUserId';

export default function LikeButton(props: { postId: string }) {
  const userId = useSessionUserId();
  // Keyed so a new post or user starts from an empty state, not the last one's.
  return (
    <LikeButtonBody
      key={`${props.postId}:${userId ?? ''}`}
      {...props}
      userId={userId}
    />
  );
}

function LikeButtonBody(props: { postId: string; userId: string | null }) {
  const { userId } = props;
  const liked = useStore(
    ['likes'],
    async () => (userId === null ? false : isLiked(props.postId, userId)),
    [props.postId, userId],
  );

  return (
    <span
      data-remote="mfe_engage/LikeButton"
      data-postid={String(props.postId ?? '')}
    >
      <ToggleButton
        label="Like"
        pressed={liked === true}
        disabled={userId === null}
        onToggle={() => {
          if (userId !== null) {
            // A failed write leaves the pressed state as the store has it.
            toggleLike(props.postId, userId).catch(() => undefined);
          }
        }}
      />
    </span>
  );
}
