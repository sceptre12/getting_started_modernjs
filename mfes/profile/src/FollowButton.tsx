import { setFollow } from '@funglr/shared';

export interface FollowButtonProps {
  viewerId: string;
  userId: string;
  following: boolean;
}

// Follow / Unfollow toggle (DM-12). The repository is the guard; the button
// is never rendered for the viewer's own row.
export default function FollowButton({
  viewerId,
  userId,
  following,
}: FollowButtonProps) {
  return (
    <button
      type="button"
      onClick={() => {
        setFollow(viewerId, userId, !following).catch(() => undefined);
      }}
    >
      {following ? 'Unfollow' : 'Follow'}
    </button>
  );
}
