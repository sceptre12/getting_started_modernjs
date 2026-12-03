import { follow, isFollowing, unfollow, useStore } from '@funglr/shared';
import { useSessionUserId } from '../useSessionUserId';

export default function FollowButton(props: { userId: string }) {
  const { userId } = props;
  const me = useSessionUserId();
  const following = useStore(
    ['follows'],
    async () => (me ? isFollowing(me, userId) : false),
    [me, userId],
  );

  if (!me || me === userId || following === undefined) {
    return null;
  }

  const toggle = async () => {
    if (following) {
      await unfollow(me, userId);
    } else {
      await follow(me, userId);
    }
  };

  return (
    <button type="button" onClick={toggle}>
      {following ? 'Unfollow' : 'Follow'}
    </button>
  );
}
