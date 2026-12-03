import { notesCount, useStore } from '@funglr/shared';

export default function NotesCount(props: { postId: string }) {
  const count = useStore(['likes', 'reblogs'], () => notesCount(props.postId), [
    props.postId,
  ]);

  return (
    <span
      data-remote="mfe_engage/NotesCount"
      data-postid={String(props.postId ?? '')}
    >
      {`${count ?? 0} notes`}
    </span>
  );
}
