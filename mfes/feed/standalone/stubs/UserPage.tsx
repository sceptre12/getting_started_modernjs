import { Link, useParams } from '@modern-js/runtime/router';
import {
  getSessionUserId,
  follow,
  isFollowing,
  unfollow,
  useStore,
} from '@funglr/shared';

/** Stub of mfe_profiles/Profile: a user page with a working "Follow" and "Unfollow". */
export default function UserPage() {
  const { userId = '' } = useParams();
  const me = getSessionUserId();
  const following = useStore(
    ['follows'],
    () => (me ? isFollowing(me, userId) : Promise.resolve(false)),
    [me, userId],
  );
  return (
    <section data-stub="mfe_profiles/Profile">
      <h1>{userId}</h1>
      {me && me !== userId ? (
        <button
          type="button"
          onClick={() => {
            (following ? unfollow(me, userId) : follow(me, userId)).catch(
              () => undefined,
            );
          }}
        >
          {following ? 'Unfollow' : 'Follow'}
        </button>
      ) : null}
      <Link to="/dashboard">User Dashboard</Link>
    </section>
  );
}
