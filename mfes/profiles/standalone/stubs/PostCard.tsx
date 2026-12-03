export default function PostCard(props: {
  postId: string;
  rebloggedBy?: string;
}) {
  return (
    <section
      data-stub="mfe_posts/PostCard"
      data-postid={String(props.postId ?? '')}
      data-rebloggedby={String(props.rebloggedBy ?? '')}
    >
      mfe_posts/PostCard (stub)
    </section>
  );
}
