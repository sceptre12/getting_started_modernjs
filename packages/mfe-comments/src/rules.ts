// The comment rules (behaviours 23-26) as pure functions, so each rule has a
// unit test of its own. No data access here.
import type { Comment } from '@funglr/contract';

/** Oldest first; ties (same millisecond stamp) fall back to the id. */
export function sortOldestFirst(comments: Comment[]): Comment[] {
  return [...comments].sort(
    (a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id),
  );
}

/** 23: an empty (or blank) reply cannot be sent. */
export function isReplyValid(text: string): boolean {
  return text.trim().length > 0;
}

/** 26: the comment's author and the post's author may delete it; nobody else. */
export function canDeleteComment(
  comment: Pick<Comment, 'authorId'>,
  userId: string | undefined,
  postAuthorId: string,
): boolean {
  if (!userId) {
    return false;
  }
  return userId === comment.authorId || userId === postAuthorId;
}

export interface ThreadView {
  /** The oldest comment, always shown (25). */
  first: Comment | undefined;
  /** The other comments, oldest first; shown only when opened or expanded. */
  rest: Comment[];
  /** Whether the "More comments" button exists (D18: 2 or more comments, not expanded). */
  showMoreButton: boolean;
  /** The comments below the first that are visible right now. */
  visibleRest: Comment[];
}

/**
 * 25 and 34: the oldest comment, then the rest behind "More comments", closed
 * by default. `expanded` (the post page) opens everything and drops the button.
 */
export function viewThread(
  comments: Comment[],
  open: boolean,
  expanded: boolean,
): ThreadView {
  const sorted = sortOldestFirst(comments);
  const [first, ...rest] = sorted;
  const showMoreButton = !expanded && rest.length > 0;
  const visibleRest = expanded || open ? rest : [];
  return { first, rest, showMoreButton, visibleRest };
}

/** Display name of a comment's author (the user may have been removed). */
export function commenterName(
  user: { firstName: string; lastName: string } | undefined,
): string {
  return user ? `${user.firstName} ${user.lastName}` : 'Unknown user';
}
