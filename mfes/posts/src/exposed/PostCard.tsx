export default function PostCard(props: {
  postId: string;
  rebloggedBy?: string;
}) {
  return (
    <section
      data-remote="mfe_posts/PostCard"
      data-postid={String(props.postId ?? '')}
      data-rebloggedby={String(props.rebloggedBy ?? '')}
    >
      mfe_posts/PostCard
    </section>
  );
}
