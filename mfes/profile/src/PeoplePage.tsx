import { listFollowing, listUsers, useLiveQuery } from '@funglr/shared';
import type { User } from '@funglr/shared';
import { Link } from '@modern-js/runtime/router';

import FollowButton from './FollowButton';
import { fullName } from './fullName';
import { userPath } from './paths';

interface PeopleData {
  others: User[];
  followingIds: string[];
}

export interface PeoplePageProps {
  viewerId: string;
}

// `/people` (a11y-names.md AN-6, AN-7, AN-10): every other user as a
// listitem holding the profile link and the Follow or Unfollow button.
export default function PeoplePage({ viewerId }: PeoplePageProps) {
  const data = useLiveQuery<PeopleData>(
    ['users', 'follows'],
    async () => {
      const users = await listUsers();
      const following = await listFollowing(viewerId);
      return {
        others: users.filter(user => user.id !== viewerId),
        followingIds: following.map(row => row.followeeId),
      };
    },
    [viewerId],
  );

  if (data === undefined) {
    return null;
  }
  return (
    <section aria-label="people MFE">
      <h1>People</h1>
      {data.others.length === 0 ? (
        <p>No other people yet</p>
      ) : (
        <ul>
          {data.others.map(user => (
            <li key={user.id}>
              <Link to={userPath(user.id)}>{fullName(user)}</Link>
              <FollowButton
                viewerId={viewerId}
                userId={user.id}
                following={data.followingIds.includes(user.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
