import type { PostListProps } from '@funglr/contract';
import { Stub } from '../stub';

export default function PostList({ items, emptyText = '' }: PostListProps) {
  return (
    <Stub
      name="funglr_posts/PostList"
      detail={`items=${items.length} emptyText=${emptyText}`}
    />
  );
}
