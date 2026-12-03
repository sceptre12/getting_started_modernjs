import { Link } from '@modern-js/runtime/router';
import { useLiveQuery, useSession } from '@funglr/contract';
import { FollowButton } from '../components/FollowButton';
import { fullName, listOtherUsers } from '../lib/people';

export default function PeoplePage() {
  const session = useSession();
  const viewerId = session?.userId ?? '';
  const users = useLiveQuery(
    ['users'],
    () => (viewerId ? listOtherUsers(viewerId) : Promise.resolve([])),
    [viewerId],
  );

  if (!session) {
    return <p>Sign in required</p>;
  }
  return (
    <section aria-label="People">
      <h1>People</h1>
      {users && users.length === 0 ? <p>No other users yet.</p> : null}
      <ul>
        {(users ?? []).map(user => (
          <li key={user.id}>
            <Link to={`/user/${user.id}`}>{fullName(user)}</Link>{' '}
            <FollowButton viewerId={viewerId} targetId={user.id} />
          </li>
        ))}
      </ul>
    </section>
  );
}
