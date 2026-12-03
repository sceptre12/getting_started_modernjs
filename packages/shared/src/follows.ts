import { deleteRecord, getAllByIndex, getRecord, putRecord } from './db';
import { emitChange } from './events';
import type { Follow } from './types';

const followId = (followerId: string, followeeId: string) =>
  `${followerId}:${followeeId}`;

export async function follow(
  followerId: string,
  followeeId: string,
): Promise<void> {
  if (followerId === followeeId) {
    return;
  }
  const id = followId(followerId, followeeId);
  if (await getRecord<Follow>('follows', id)) {
    return;
  }
  await putRecord('follows', {
    id,
    followerId,
    followeeId,
    createdAt: Date.now(),
  });
  emitChange({ store: 'follows', op: 'put', id });
}

export async function unfollow(
  followerId: string,
  followeeId: string,
): Promise<void> {
  const id = followId(followerId, followeeId);
  if (!(await getRecord<Follow>('follows', id))) {
    return;
  }
  await deleteRecord('follows', id);
  emitChange({ store: 'follows', op: 'delete', id });
}

export async function isFollowing(
  followerId: string,
  followeeId: string,
): Promise<boolean> {
  return (
    (await getRecord<Follow>('follows', followId(followerId, followeeId))) !==
    undefined
  );
}

export async function countFollowers(userId: string): Promise<number> {
  return (await getAllByIndex<Follow>('follows', 'followeeId', userId)).length;
}

export async function countFollowing(userId: string): Promise<number> {
  return (await getAllByIndex<Follow>('follows', 'followerId', userId)).length;
}
