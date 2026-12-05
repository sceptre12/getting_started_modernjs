// Likes and reblogs (DM-8, DM-9). Set and clear are idempotent: a call that
// changes nothing writes nothing and sends no event.
import { transact } from './db';
import type { TxContext } from './db';
import { ForbiddenActionError, NotFoundError } from './errors';
import { compositeId } from './ids';
import { oldestFirst } from './sort';
import type { Like, Post, Reblog, User } from './types';

async function setRow(
  ctx: TxContext,
  store: 'likes' | 'reblogs',
  postId: string,
  userId: string,
  on: boolean,
): Promise<void> {
  const id = compositeId(postId, userId);
  const existing = await ctx.get<Like | Reblog>(store, id);
  if (on && !existing) {
    await ctx.put(store, { id, postId, userId, createdAt: Date.now() });
  } else if (!on && existing) {
    await ctx.remove(store, id);
  }
}

export async function setLike(
  postId: string,
  userId: string,
  on: boolean,
): Promise<void> {
  await transact(['users', 'posts', 'likes'], 'readwrite', async ctx => {
    if (!(await ctx.get<User>('users', userId))) {
      throw new NotFoundError('User');
    }
    if (!(await ctx.get<Post>('posts', postId))) {
      throw new NotFoundError('Post');
    }
    await setRow(ctx, 'likes', postId, userId, on);
  });
}

export async function setReblog(
  postId: string,
  userId: string,
  on: boolean,
): Promise<void> {
  await transact(['users', 'posts', 'reblogs'], 'readwrite', async ctx => {
    if (!(await ctx.get<User>('users', userId))) {
      throw new NotFoundError('User');
    }
    const post = await ctx.get<Post>('posts', postId);
    if (!post) {
      throw new NotFoundError('Post');
    }
    if (on && post.authorId === userId) {
      throw new ForbiddenActionError('A user cannot reblog their own post');
    }
    await setRow(ctx, 'reblogs', postId, userId, on);
  });
}

export async function listLikes(postId: string): Promise<Like[]> {
  const rows = await transact(['likes'], 'readonly', ctx =>
    ctx.getAllByIndex<Like>('likes', 'postId', postId),
  );
  return oldestFirst(rows, row => row.createdAt);
}

export async function listReblogs(postId: string): Promise<Reblog[]> {
  const rows = await transact(['reblogs'], 'readonly', ctx =>
    ctx.getAllByIndex<Reblog>('reblogs', 'postId', postId),
  );
  return oldestFirst(rows, row => row.createdAt);
}

export async function listReblogsByUser(userId: string): Promise<Reblog[]> {
  const rows = await transact(['reblogs'], 'readonly', ctx =>
    ctx.getAllByIndex<Reblog>('reblogs', 'userId', userId),
  );
  return oldestFirst(rows, row => row.createdAt);
}

// DM-8: notes = likes + reblogs of the post.
export function getNotes(postId: string): Promise<number> {
  return transact(['likes', 'reblogs'], 'readonly', async ctx => {
    const likes = await ctx.countByIndex('likes', 'postId', postId);
    const reblogs = await ctx.countByIndex('reblogs', 'postId', postId);
    return likes + reblogs;
  });
}
