import { RemoteBoundary, type PostListProps } from '@funglr/contract';
import PostCard from './PostCard';

export function itemKey({ post, rebloggedBy }: PostListProps['items'][number]) {
  return rebloggedBy
    ? `reblog:${post.id}:${rebloggedBy.id}`
    : `post:${post.id}`;
}

export default function PostList({ items, emptyText = '' }: PostListProps) {
  if (items.length === 0) {
    return emptyText ? <p>{emptyText}</p> : <></>;
  }
  return (
    <RemoteBoundary>
      {items.map(item => (
        <PostCard key={itemKey(item)} item={item} />
      ))}
    </RemoteBoundary>
  );
}
