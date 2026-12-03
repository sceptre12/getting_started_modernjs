// Write rules of the posts MFE: delete (22), like (27), reblog (28).
import {
  del,
  get,
  getAllByIndex,
  likeId,
  put,
  reblogId,
  stamp,
  tx,
} from '@funglr/contract';

/**
 * Delete a post and everything attached to it in ONE transaction: its file,
 * comments, likes and reblogs. Only the author may delete; for anyone else
 * nothing is written and `false` is returned.
 */
export function deletePost(postId: string, userId: string): Promise<boolean> {
  return tx(
    ['posts', 'files', 'comments', 'likes', 'reblogs'],
    'readwrite',
    async t => {
      const post = await get('posts', postId, t);
      if (!post || post.authorId !== userId) {
        return false;
      }
      if (post.fileId) {
        await del('files', post.fileId, t);
      }
      const comments = await getAllByIndex('comments', 'postId', postId, t);
      for (const comment of comments) {
        await del('comments', comment.id, t);
      }
      const likes = await getAllByIndex('likes', 'postId', postId, t);
      for (const like of likes) {
        await del('likes', like.id, t);
      }
      const reblogs = await getAllByIndex('reblogs', 'postId', postId, t);
      for (const reblog of reblogs) {
        await del('reblogs', reblog.id, t);
      }
      await del('posts', postId, t);
      return true;
    },
  );
}

/** Toggle `userId`'s like on a post. Resolves to the new pressed state. */
export function toggleLike(postId: string, userId: string): Promise<boolean> {
  const id = likeId(postId, userId);
  return tx(['likes'], 'readwrite', async t => {
    if (await get('likes', id, t)) {
      await del('likes', id, t);
      return false;
    }
    await put('likes', { id, postId, userId, createdAt: stamp() }, t);
    return true;
  });
}

/**
 * Toggle `userId`'s reblog of a post. Only other users' posts can be
 * reblogged: for the author's own or a missing post nothing is written and
 * the result is `null`. Otherwise the new pressed state.
 */
export function toggleReblog(
  postId: string,
  userId: string,
): Promise<boolean | null> {
  const id = reblogId(postId, userId);
  return tx(['posts', 'reblogs'], 'readwrite', async t => {
    const post = await get('posts', postId, t);
    if (!post || post.authorId === userId) {
      return null;
    }
    if (await get('reblogs', id, t)) {
      await del('reblogs', id, t);
      return false;
    }
    await put('reblogs', { id, postId, userId, createdAt: stamp() }, t);
    return true;
  });
}

/** Notes = likes + reblogs (29), always printed as "<n> notes" (D12). */
export function notesText(likes: number, reblogs: number): string {
  return `${likes + reblogs} notes`;
}

export function fullName(user: { firstName: string; lastName: string }) {
  return `${user.firstName} ${user.lastName}`;
}
