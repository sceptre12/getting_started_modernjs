import type { PostCardProps } from '@funglr/contract';
import { Stub } from '../stub';

export default function PostCard({ item, expanded = false }: PostCardProps) {
  return (
    <Stub
      name="funglr_posts/PostCard"
      detail={`post=${item.post.id} expanded=${String(expanded)}`}
    />
  );
}
