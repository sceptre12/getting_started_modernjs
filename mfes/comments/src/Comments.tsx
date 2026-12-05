import { useState } from 'react';
import { deleteComment, useLiveQuery, useSession } from '@funglr/shared';
import type { CommentsProps } from '@funglr/shared';

import { canDelete, loadComments } from './commentData';
import type { CommentView } from './commentData';
import ReplyForm from './ReplyForm';

export type { CommentsProps };

const COMMENT_STORES = ['comments', 'users', 'posts'] as const;

// The comment section (contracts/mfe-interface.md MF-3): reply box, the
// oldest comment, `More comments` for the rest (closed unless `expanded`),
// and `Delete comment` for the comment's author and the post's author only.
export default function Comments({ postId, expanded }: CommentsProps) {
  const session = useSession();
  const viewerId = session ? session.userId : null;
  const [open, setOpen] = useState(Boolean(expanded));
  const [failed, setFailed] = useState(false);

  const data = useLiveQuery(COMMENT_STORES, () => loadComments(postId), [
    postId,
  ]);

  if (!data) {
    return null;
  }

  const [first, ...rest] = data.items;

  const remove = (view: CommentView) => {
    if (viewerId === null) {
      return;
    }
    setFailed(false);
    deleteComment(view.comment.id, viewerId).catch(() => setFailed(true));
  };

  const renderItem = (view: CommentView) => (
    <li key={view.comment.id} aria-label={view.authorName}>
      <p>{view.authorName}</p>
      <p>{view.comment.body}</p>
      {canDelete(viewerId, view.comment, data.postAuthorId) ? (
        <button type="button" onClick={() => remove(view)}>
          Delete comment
        </button>
      ) : null}
    </li>
  );

  return (
    <section aria-label="Comments">
      {viewerId !== null ? (
        <ReplyForm postId={postId} viewerId={viewerId} />
      ) : null}
      {first ? <ul>{renderItem(first)}</ul> : null}
      {rest.length > 0 ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          More comments
        </button>
      ) : null}
      {rest.length > 0 && open ? <ul>{rest.map(renderItem)}</ul> : null}
      {failed ? <p role="alert">That action could not be completed</p> : null}
    </section>
  );
}
