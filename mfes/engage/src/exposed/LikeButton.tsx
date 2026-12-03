import { isLiked, toggleLike, useStore } from '@funglr/shared';
import { ToggleButton } from '../components/ToggleButton';
import { useSessionUserId } from '../hooks/useSessionUserId';

export default function LikeButton(props: { postId: string }) {
  const userId = useSessionUserId();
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
            toggleLike(props.postId, userId);
          }
        }}
      />
    </span>
  );
}
