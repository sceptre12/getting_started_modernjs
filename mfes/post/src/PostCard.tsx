export interface PostCardProps {
  postId: string;
  rebloggedByUserId?: string;
  expanded?: boolean;
}

export default function PostCard({ postId }: PostCardProps) {
  return <div aria-label="PostCard stub">PostCard stub for {postId}</div>;
}
