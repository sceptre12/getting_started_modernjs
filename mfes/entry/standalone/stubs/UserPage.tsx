import { useParams } from '@modern-js/runtime/router';
import { getUser, useStore } from '@funglr/shared';

/** Stand-in for mfe_profiles/Profile on `/user/:userId`: shows "First Last" so the landing after signup and login is observable. */
export default function UserPage() {
  const { userId = '' } = useParams();
  const user = useStore(['users'], () => getUser(userId), [userId]);
  return (
    <section data-stub="mfe_profiles/Profile">
      {user ? <h1>{`${user.firstName} ${user.lastName}`}</h1> : <p>Loading</p>}
    </section>
  );
}
