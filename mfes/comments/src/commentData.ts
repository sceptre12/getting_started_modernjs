import { getPost, getUser, listComments } from '@funglr/shared';
import type { Comment, User } from '@funglr/shared';

export interface CommentView {
  comment: Comment;
  authorName: string;
}

export interface CommentsData {
  postAuthorId: string | null;
  items: CommentView[];
}

export function fullName(user: User | undefined): string {
  return user ? `${user.firstName} ${user.lastName}` : 'Unknown user';
}

// One read of everything the section shows; used with useLiveQuery over
// comments, users and posts so every change shows at once (EV-4). The
// comment order comes from listComments (DM-13: oldest first, ties by id).
export async function loadComments(postId: string): Promise<CommentsData> {
  const [post, comments] = await Promise.all([
    getPost(postId),
    listComments(postId),
  ]);
  const authorIds = Array.from(
    new Set(comments.map(comment => comment.authorId)),
  );
  const authors = await Promise.all(authorIds.map(id => getUser(id)));
  const names = new Map<string, string>();
  authorIds.forEach((id, index) => {
    names.set(id, fullName(authors[index]));
  });
  return {
    postAuthorId: post ? post.authorId : null,
    items: comments.map(comment => ({
      comment,
      authorName: names.get(comment.authorId) ?? 'Unknown user',
    })),
  };
}

// DM-10: the comment's author or the post's author may delete it.
export function canDelete(
  viewerId: string | null,
  comment: Comment,
  postAuthorId: string | null,
): boolean {
  return (
    viewerId !== null &&
    (comment.authorId === viewerId || postAuthorId === viewerId)
  );
}
