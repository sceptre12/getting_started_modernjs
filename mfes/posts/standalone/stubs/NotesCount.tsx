import { useStore, notesCount } from '@funglr/shared';

export default function NotesCount(props: { postId: string }) {
  const n = useStore(['likes', 'reblogs'], () => notesCount(props.postId), [
    props.postId,
  ]);
  return <span data-stub="mfe_engage/NotesCount">{n ?? 0} notes</span>;
}
