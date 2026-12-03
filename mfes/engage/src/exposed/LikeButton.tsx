export default function LikeButton(props: { postId: string }) {
  return (
    <section
      data-remote="mfe_engage/LikeButton"
      data-postid={String(props.postId ?? '')}
    >
      mfe_engage/LikeButton
    </section>
  );
}
