// Follows (DM-12). Rows are returned newest first.
import { transact } from './db';
import { ForbiddenActionError, NotFoundError } from './errors';
import { compositeId } from './ids';
import { newestFirst } from './sort';
import type { Follow, User } from './types';

export async function setFollow(
  followerId: string,
  followeeId: string,
  on: boolean,
): Promise<void> {
  if (followerId === followeeId) {
    throw new ForbiddenActionError('A user cannot follow themselves');
  }
  await transact(['users', 'follows'], 'readwrite', async ctx => {
    if (!(await ctx.get<User>('users', followerId))) {
      throw new NotFoundError('User');
    }
    if (!(await ctx.get<User>('users', followeeId))) {
      throw new NotFoundError('User');
    }
    const id = compositeId(followerId, followeeId);
    const existing = await ctx.get<Follow>('follows', id);
    if (on && !existing) {
      await ctx.put('follows', {
        id,
        followerId,
        followeeId,
        createdAt: Date.now(),
      });
    } else if (!on && existing) {
      await ctx.remove('follows', id);
    }
  });
}

export async function listFollowing(userId: string): Promise<Follow[]> {
  const rows = await transact(['follows'], 'readonly', ctx =>
    ctx.getAllByIndex<Follow>('follows', 'followerId', userId),
  );
  return newestFirst(rows, row => row.createdAt);
}

export async function listFollowers(userId: string): Promise<Follow[]> {
  const rows = await transact(['follows'], 'readonly', ctx =>
    ctx.getAllByIndex<Follow>('follows', 'followeeId', userId),
  );
  return newestFirst(rows, row => row.createdAt);
}
