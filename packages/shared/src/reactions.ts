import { deleteRecord, getAllByIndex, getRecord, putRecord } from './db';
import { emitChange } from './events';
import type { Like, Reblog } from './types';

type ReactionStore = 'likes' | 'reblogs';

async function toggle(
  store: ReactionStore,
  postId: string,
  userId: string,
): Promise<boolean> {
  const id = `${postId}:${userId}`;
  const existing = await getRecord<Like | Reblog>(store, id);
  if (existing) {
    await deleteRecord(store, id);
    emitChange({ store, op: 'delete', id });
    return false;
  }
  await putRecord(store, { id, postId, userId, createdAt: Date.now() });
  emitChange({ store, op: 'put', id });
  return true;
}

export const toggleLike = (postId: string, userId: string) =>
  toggle('likes', postId, userId);

export const toggleReblog = (postId: string, userId: string) =>
  toggle('reblogs', postId, userId);

export async function isLiked(
  postId: string,
  userId: string,
): Promise<boolean> {
  return (await getRecord<Like>('likes', `${postId}:${userId}`)) !== undefined;
}

export async function isReblogged(
  postId: string,
  userId: string,
): Promise<boolean> {
  return (
    (await getRecord<Reblog>('reblogs', `${postId}:${userId}`)) !== undefined
  );
}

/** likes + reblogs */
export async function notesCount(postId: string): Promise<number> {
  const [likes, reblogs] = await Promise.all([
    getAllByIndex<Like>('likes', 'postId', postId),
    getAllByIndex<Reblog>('reblogs', 'postId', postId),
  ]);
  return likes.length + reblogs.length;
}
