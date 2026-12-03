import type { IndexName, StoreName } from './types';

export const DB_NAME = 'funglr';
export const DB_VERSION = 1;
export const SESSION_KEY = 'funglr.session.v1';
export const CHANGE_EVENT = 'funglr:change';
export const CHANNEL = 'funglr';
/** 1 MB: larger files are refused. */
export const MAX_FILE_BYTES = 1048576;

export const STORES: StoreName[] = [
  'users',
  'posts',
  'files',
  'comments',
  'likes',
  'reblogs',
  'follows',
];

/** Object store layout: keyPath `id` everywhere; indexes per store. */
export const STORE_SCHEMA: {
  [S in StoreName]: {
    indexes: { name: IndexName<S>; unique?: boolean }[];
  };
} = {
  users: { indexes: [{ name: 'email', unique: true }] },
  posts: { indexes: [{ name: 'authorId' }, { name: 'createdAt' }] },
  files: { indexes: [] },
  comments: { indexes: [{ name: 'postId' }] },
  likes: { indexes: [{ name: 'postId' }, { name: 'userId' }] },
  reblogs: { indexes: [{ name: 'postId' }, { name: 'userId' }] },
  follows: { indexes: [{ name: 'followerId' }, { name: 'followeeId' }] },
};

export const likeId = (postId: string, userId: string) => `${postId}:${userId}`;
export const reblogId = (postId: string, userId: string) =>
  `${postId}:${userId}`;
export const followId = (followerId: string, followeeId: string) =>
  `${followerId}>${followeeId}`;
