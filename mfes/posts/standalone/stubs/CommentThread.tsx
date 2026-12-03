export default function CommentThread(props: {
  postId: string;
  expanded: boolean;
}) {
  return (
    <section
      data-stub="mfe_engage/CommentThread"
      data-postid={String(props.postId ?? '')}
      data-expanded={String(props.expanded ?? '')}
    >
      mfe_engage/CommentThread (stub)
    </section>
  );
}
