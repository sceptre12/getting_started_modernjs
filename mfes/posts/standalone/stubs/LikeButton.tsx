export default function LikeButton(props: { postId: string }) {
  return (
    <button type="button" aria-pressed={false} data-postid={props.postId}>
      Like
    </button>
  );
}
