import { lazy } from 'react';
import { useParams } from '@modern-js/runtime/router';
import {
  RemoteBoundary,
  get,
  useLiveQuery,
  useSession,
} from '@funglr/contract';
import { FollowButton } from '../components/FollowButton';
import { followCounts, fullName, profileItems } from '../lib/people';

const PostList = lazy(() => import('funglr_posts/PostList'));

export default function ProfilePage() {
  const { userId = '' } = useParams();
  const session = useSession();
  // `null` means looked up and not found; `undefined` means still loading.
  const user = useLiveQuery(
    ['users'],
    async () => (await get('users', userId)) ?? null,
    [userId],
  );
  const counts = useLiveQuery(['follows'], () => followCounts(userId), [
    userId,
  ]);
  const items = useLiveQuery(
    ['posts', 'reblogs', 'users'],
    () => profileItems(userId),
    [userId],
  );

  if (user === undefined) {
    return null;
  }
  if (user === null) {
    return <p>User not found</p>;
  }
  return (
    <section aria-label="Profile">
      <h1>{fullName(user)}</h1>
      <p>
        <span>{counts?.followers ?? 0} followers</span>{' '}
        <span>{counts?.following ?? 0} following</span>
      </p>
      {session ? (
        <FollowButton viewerId={session.userId} targetId={user.id} />
      ) : null}
      <RemoteBoundary>
        <PostList items={items ?? []} emptyText="No posts yet." />
      </RemoteBoundary>
    </section>
  );
}
