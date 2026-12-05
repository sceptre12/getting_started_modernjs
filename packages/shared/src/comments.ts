// Comments (DM-10).
import { transact } from './db';
import { ForbiddenActionError, NotFoundError, ValidationError } from './errors';
import { newId } from './ids';
import { oldestFirst } from './sort';
import type { Comment, Post, User } from './types';

export async function addComment(
  postId: string,
  authorId: string,
  body: string,
): Promise<Comment> {
  if (body.trim() === '') {
    throw new ValidationError('Comment body is required');
  }
  const comment: Comment = {
    id: newId(),
    postId,
    authorId,
    body,
    createdAt: Date.now(),
  };
  await transact(['users', 'posts', 'comments'], 'readwrite', async ctx => {
    if (!(await ctx.get<User>('users', authorId))) {
      throw new NotFoundError('User');
    }
    if (!(await ctx.get<Post>('posts', postId))) {
      throw new NotFoundError('Post');
    }
    await ctx.put('comments', comment);
  });
  return comment;
}

export async function listComments(postId: string): Promise<Comment[]> {
  const rows = await transact(['comments'], 'readonly', ctx =>
    ctx.getAllByIndex<Comment>('comments', 'postId', postId),
  );
  return oldestFirst(rows, comment => comment.createdAt);
}

export async function deleteComment(
  id: string,
  actingUserId: string,
): Promise<void> {
  await transact(['posts', 'comments'], 'readwrite', async ctx => {
    const comment = await ctx.get<Comment>('comments', id);
    if (!comment) {
      throw new NotFoundError('Comment');
    }
    const post = await ctx.get<Post>('posts', comment.postId);
    const allowed =
      comment.authorId === actingUserId ||
      (post && post.authorId === actingUserId);
    if (!allowed) {
      throw new ForbiddenActionError(
        'Only the comment or post author may delete it',
      );
    }
    await ctx.remove('comments', id);
  });
}
