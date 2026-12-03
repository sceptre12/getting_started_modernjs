import { useParams } from '@modern-js/runtime/router';
import { get, useLiveQuery } from '@funglr/contract';

// Standalone only: the profile belongs to the people MFE, so this run just
// confirms who signed in after Signup or Login.
export default function StandaloneLanding() {
  const { userId = '' } = useParams();
  const user = useLiveQuery(['users'], () => get('users', userId), [userId]);
  return (
    <section>
      <h1>Signed in</h1>
      <p>
        {user
          ? `${user.firstName} ${user.lastName} is signed in.`
          : 'Loading the signed-in user...'}
      </p>
      <p>The profile page is served by the people MFE.</p>
    </section>
  );
}
