import { listComments, useStore } from '@funglr/shared';

export default function CommentThread(props: {
  postId: string;
  expanded: boolean;
}) {
  const comments = useStore(['comments'], () => listComments(props.postId), [
    props.postId,
  ]);
  return (
    <section data-stub="mfe_engage/CommentThread">
      {(comments ?? []).map((c: { id: string; body: string }) => (
        <p key={c.id}>{c.body}</p>
      ))}
    </section>
  );
}
