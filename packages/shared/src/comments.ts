import { deleteRecord, getAllByIndex, putRecord } from './db';
import { emitChange } from './events';
import type { Comment } from './types';

export async function addComment(
  postId: string,
  authorId: string,
  body: string,
): Promise<Comment> {
  const comment: Comment = {
    id: crypto.randomUUID(),
    postId,
    authorId,
    body,
    createdAt: Date.now(),
  };
  await putRecord('comments', comment);
  emitChange({ store: 'comments', op: 'put', id: comment.id });
  return comment;
}

/** Oldest first. */
export async function listComments(postId: string): Promise<Comment[]> {
  const rows = await getAllByIndex<Comment>('comments', 'postId', postId);
  return rows.sort((a, b) => a.createdAt - b.createdAt);
}

export async function deleteComment(id: string): Promise<void> {
  await deleteRecord('comments', id);
  emitChange({ store: 'comments', op: 'delete', id });
}
