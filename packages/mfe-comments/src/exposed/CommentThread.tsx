import { useId, useState, type FormEvent } from 'react';
import {
  del,
  getAll,
  getAllByIndex,
  newId,
  put,
  stamp,
  useLiveQuery,
  useSession,
  type CommentThreadProps,
  type Comment,
  type User,
} from '@funglr/contract';
import {
  canDeleteComment,
  commenterName,
  isReplyValid,
  viewThread,
} from '../rules';

interface ThreadData {
  comments: Comment[];
  names: Record<string, string>;
}

async function loadThread(postId: string): Promise<ThreadData> {
  const [comments, users] = await Promise.all([
    getAllByIndex('comments', 'postId', postId),
    getAll('users'),
  ]);
  const byId = new Map<string, User>(users.map(u => [u.id, u]));
  const names: Record<string, string> = {};
  for (const c of comments) {
    names[c.authorId] = commenterName(byId.get(c.authorId));
  }
  return { comments, names };
}

/** The reply box and comments of one post (behaviours 23-26, 34). */
export default function CommentThread({
  postId,
  postAuthorId,
  expanded = false,
}: CommentThreadProps) {
  const session = useSession();
  const userId = session?.userId;
  const inputId = useId();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const data = useLiveQuery(['comments', 'users'], () => loadThread(postId), [
    postId,
  ]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!userId || !isReplyValid(text)) {
      return;
    }
    setError('');
    try {
      await put('comments', {
        id: newId(),
        postId,
        authorId: userId,
        body: text.trim(),
        createdAt: stamp(),
      });
      setText('');
    } catch {
      setError('Could not send your reply. Please try again.');
    }
  };

  const remove = async (commentId: string) => {
    setError('');
    try {
      await del('comments', commentId);
    } catch {
      setError('Could not delete the comment. Please try again.');
    }
  };

  const view = viewThread(data?.comments ?? [], open, expanded);
  const shown = view.first ? [view.first, ...view.visibleRest] : [];

  return (
    <section aria-label="Comments">
      {userId ? (
        <form onSubmit={submit}>
          <label htmlFor={inputId}>Write a reply...</label>
          <textarea
            id={inputId}
            value={text}
            rows={2}
            onChange={e => setText(e.target.value)}
          />
          <button type="submit" disabled={!isReplyValid(text)}>
            Submit
          </button>
        </form>
      ) : (
        <p>Sign in required</p>
      )}
      {error ? <p role="alert">{error}</p> : null}
      {shown.length > 0 ? (
        <ul>
          {shown.map(comment => (
            <li key={comment.id}>
              <strong>{data?.names[comment.authorId]}</strong>{' '}
              <span>{comment.body}</span>{' '}
              {canDeleteComment(comment, userId, postAuthorId) ? (
                <button type="button" onClick={() => remove(comment.id)}>
                  Delete comment
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {view.showMoreButton ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(value => !value)}
        >
          More comments
        </button>
      ) : null}
    </section>
  );
}
