import {
  getSessionUserId,
  follow,
  listUsers,
  isFollowing,
  unfollow,
  useStore,
} from '@funglr/shared';

/** Stub of mfe_profiles/People: every other user with a working "Follow" and "Unfollow". */
export default function PeoplePage() {
  const me = getSessionUserId();
  const rows = useStore(
    ['users', 'follows'],
    async () => {
      const users = await listUsers();
      return Promise.all(
        users
          .filter(user => user.id !== me)
          .map(async user => ({
            user,
            following: me ? await isFollowing(me, user.id) : false,
          })),
      );
    },
    [me],
  );
  return (
    <section data-stub="mfe_profiles/People">
      <h1>People</h1>
      <ul>
        {(rows ?? []).map(({ user, following }) => (
          <li key={user.id}>
            <span>{`${user.firstName} ${user.lastName}`}</span>
            <button
              type="button"
              onClick={() => {
                if (me) {
                  (following
                    ? unfollow(me, user.id)
                    : follow(me, user.id)
                  ).catch(() => undefined);
                }
              }}
            >
              {following ? 'Unfollow' : 'Follow'}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
