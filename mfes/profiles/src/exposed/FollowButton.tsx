import { follow, isFollowing, unfollow, useStore } from '@funglr/shared';
import { useSessionUserId } from '../useSessionUserId';

/** Keyed by the (me, userId) pair so following state never carries over. */
export default function FollowButton(props: { userId: string }) {
  const me = useSessionUserId();
  return (
    <FollowButtonBody
      key={`${me ?? ''}:${props.userId}`}
      me={me}
      userId={props.userId}
    />
  );
}

function FollowButtonBody(props: { me: string | null; userId: string }) {
  const { me, userId } = props;
  const following = useStore(
    ['follows'],
    async () => (me ? isFollowing(me, userId) : false),
    [me, userId],
  );

  if (!me || me === userId || following === undefined) {
    return null;
  }

  const toggle = async () => {
    try {
      if (following) {
        await unfollow(me, userId);
      } else {
        await follow(me, userId);
      }
    } catch {
      // The store is unchanged; the button stays usable.
    }
  };

  return (
    <button type="button" onClick={toggle}>
      {following ? 'Unfollow' : 'Follow'}
    </button>
  );
}
