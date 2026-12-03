import { PostCardView } from '../PostCardView';

export default function PostCard(props: {
  postId: string;
  rebloggedBy?: string;
}) {
  return (
    <PostCardView
      postId={props.postId}
      rebloggedBy={props.rebloggedBy}
      expanded={false}
    />
  );
}
