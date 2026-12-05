export interface CommentsProps {
  postId: string;
  expanded?: boolean;
}

export default function Comments({ postId }: CommentsProps) {
  return <div aria-label="Comments stub">Comments stub for {postId}</div>;
}
