export default function NotesCount(props: { postId: string }) {
  return (
    <section
      data-remote="mfe_engage/NotesCount"
      data-postid={String(props.postId ?? '')}
    >
      mfe_engage/NotesCount
    </section>
  );
}
