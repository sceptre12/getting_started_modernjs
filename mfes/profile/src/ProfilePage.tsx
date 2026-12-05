import {
  getUser,
  listFollowers,
  listFollowing,
  listProfileItems,
  useLiveQuery,
} from '@funglr/shared';
import type { User } from '@funglr/shared';

import FollowButton from './FollowButton';
import PostCardRemote from './PostCardRemote';
import { fullName } from './fullName';

interface ProfileData {
  user: User | undefined;
  followers: number;
  following: number;
  isFollowing: boolean;
}

export interface ProfilePageProps {
  userId: string;
  viewerId: string;
}

// `/user/:userId` (routes.md RT-7, a11y-names.md AN-2, AN-6, AN-8): the full
// name heading, the two counts, Follow or Unfollow on another user's profile
// and the profile list from `listProfileItems` (ST-11), never merged here.
export default function ProfilePage({ userId, viewerId }: ProfilePageProps) {
  const data = useLiveQuery<ProfileData>(
    ['users', 'follows'],
    async () => {
      const user = await getUser(userId);
      if (!user) {
        return { user, followers: 0, following: 0, isFollowing: false };
      }
      const followers = await listFollowers(userId);
      const following = await listFollowing(userId);
      return {
        user,
        followers: followers.length,
        following: following.length,
        isFollowing: followers.some(row => row.followerId === viewerId),
      };
    },
    [userId, viewerId],
  );
  const items = useLiveQuery(
    ['posts', 'reblogs'],
    () => listProfileItems(userId),
    [userId],
  );

  if (data === undefined) {
    return null;
  }
  if (!data.user) {
    return <p role="alert">User not found</p>;
  }
  return (
    <section aria-label="profile MFE">
      <h1>{fullName(data.user)}</h1>
      <p>{`${data.followers} followers`}</p>
      <p>{`${data.following} following`}</p>
      {userId !== viewerId && (
        <FollowButton
          viewerId={viewerId}
          userId={userId}
          following={data.isFollowing}
        />
      )}
      {(items ?? []).map(item => (
        <div key={item.id}>
          <PostCardRemote
            postId={item.postId}
            rebloggedByUserId={
              item.kind === 'reblog' ? item.rebloggerId : undefined
            }
          />
        </div>
      ))}
    </section>
  );
}
