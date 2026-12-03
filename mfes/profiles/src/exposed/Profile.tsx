import {
  countFollowers,
  countFollowing,
  getUser,
  listProfileItems,
  useStore,
} from '@funglr/shared';
import { useParams } from '@modern-js/runtime/router';
import PostCard from 'mfe_posts/PostCard';
import { fullName } from '../fullName';
import FollowButton from './FollowButton';

export default function Profile() {
  const { userId = '' } = useParams();
  return <ProfileBody key={userId} userId={userId} />;
}

function ProfileBody(props: { userId: string }) {
  const { userId } = props;
  const data = useStore(
    ['users', 'posts', 'reblogs', 'follows'],
    async () => {
      const user = await getUser(userId);
      if (!user) {
        return { user: undefined, followers: 0, following: 0, items: [] };
      }
      const [followers, following, items] = await Promise.all([
        countFollowers(userId),
        countFollowing(userId),
        listProfileItems(userId),
      ]);
      return { user, followers, following, items };
    },
    [userId],
  );

  if (!data) {
    return null;
  }
  if (!data.user) {
    return <p>User not found</p>;
  }

  return (
    <section>
      <h1>{fullName(data.user)}</h1>
      <p>{data.followers} followers</p>
      <p>{data.following} following</p>
      <FollowButton userId={userId} />
      {data.items.map(item => (
        <PostCard
          key={`${item.post.id}:${item.rebloggedBy ?? ''}`}
          postId={item.post.id}
          rebloggedBy={item.rebloggedBy}
        />
      ))}
    </section>
  );
}
