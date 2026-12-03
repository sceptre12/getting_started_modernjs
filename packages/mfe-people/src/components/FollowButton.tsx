import { useState } from 'react';
import { useLiveQuery } from '@funglr/contract';
import { isFollowing, toggleFollow } from '../lib/people';

interface FollowButtonProps {
  viewerId: string;
  targetId: string;
}

/** Follow / Unfollow. Renders nothing for your own profile (no self-follow). */
export function FollowButton({ viewerId, targetId }: FollowButtonProps) {
  const [busy, setBusy] = useState(false);
  const following = useLiveQuery(
    ['follows'],
    () => isFollowing(viewerId, targetId),
    [viewerId, targetId],
  );
  if (viewerId === targetId || following === undefined) {
    return null;
  }
  const onClick = async () => {
    setBusy(true);
    try {
      await toggleFollow(viewerId, targetId);
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" onClick={onClick} disabled={busy}>
      {following ? 'Unfollow' : 'Follow'}
    </button>
  );
}
