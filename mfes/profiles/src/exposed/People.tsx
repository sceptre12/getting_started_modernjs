import { listUsers, useStore } from '@funglr/shared';
import { Link } from '@modern-js/runtime/router';
import { fullName } from '../fullName';
import { useSessionUserId } from '../useSessionUserId';
import FollowButton from './FollowButton';

export default function People() {
  const me = useSessionUserId();
  const users = useStore(['users'], () => listUsers());

  if (!users) {
    return null;
  }

  return (
    <section>
      <h1>People</h1>
      <ul>
        {users
          .filter(user => user.id !== me)
          .map(user => (
            <li key={user.id}>
              <Link to={`/user/${user.id}`}>{fullName(user)}</Link>
              <FollowButton userId={user.id} />
            </li>
          ))}
      </ul>
    </section>
  );
}
