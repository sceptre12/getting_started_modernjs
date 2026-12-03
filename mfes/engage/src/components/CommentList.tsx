import { deleteComment, type Comment } from '@funglr/shared';
import { useState } from 'react';

export type CommentRow = { comment: Comment; name: string };

type CommentListProps = {
  rows: CommentRow[];
  userId: string | null;
  postAuthorId: string | undefined;
  /** True forces the full list with no "More comments" button. */
  expanded?: boolean;
};

/** Oldest comment first; the rest sit behind "More comments" (25) unless `expanded` (the post page, 34), which shows every comment with no button. Delete is for the comment author and the post author (26). */
export function CommentList({
  rows,
  userId,
  postAuthorId,
  expanded = false,
}: CommentListProps) {
  const [showAll, setShowAll] = useState(false);
  const visible = expanded || showAll ? rows : rows.slice(0, 1);
  const hidden = rows.length - visible.length;

  return (
    <div>
      <ul>
        {visible.map(({ comment, name }) => {
          const canDelete =
            userId !== null &&
            (comment.authorId === userId || postAuthorId === userId);
          return (
            <li key={comment.id} data-comment-id={comment.id}>
              <strong>{name}</strong> <span>{comment.body}</span>
              {canDelete ? (
                <button
                  type="button"
                  onClick={() => {
                    // A failed delete leaves the row as it is; the list reloads on the next change.
                    deleteComment(comment.id).catch(() => undefined);
                  }}
                >
                  Delete comment
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
      {hidden > 0 ? (
        <button type="button" onClick={() => setShowAll(true)}>
          More comments
        </button>
      ) : null}
    </div>
  );
}
