// Every storage name, key, limit and event name lives here and nowhere else
// (contracts/storage.md ST-1, ST-2, ST-4; data-model.md DM-6; events.md EV-1).

export const DB_NAME = 'funglr';
export const DB_VERSION = 1;

export const STORES = [
  'users',
  'posts',
  'comments',
  'likes',
  'reblogs',
  'follows',
] as const;
export type StoreName = (typeof STORES)[number];

export const INDEXES = {
  users: { email: 'email' },
  posts: { authorId: 'authorId', createdAt: 'createdAt' },
  comments: { postId: 'postId' },
  likes: { postId: 'postId', userId: 'userId' },
  reblogs: { postId: 'postId', userId: 'userId' },
  follows: { followerId: 'followerId', followeeId: 'followeeId' },
} as const;

export const SESSION_KEY = 'funglr.session';

export const MAX_FILE_BYTES = 1048576;

export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif'] as const;
export const AUDIO_TYPES = [
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
] as const;

// Used only when the browser reports an empty File.type (S3-2).
export const EXTENSION_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
};

export const DATA_CHANGED_EVENT = 'funglr:data-changed';
export const SESSION_CHANGED_EVENT = 'funglr:session-changed';

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const DEMO_EMAIL = 'demo@funglr.test';
export const DEMO_PASSWORD = 'funglr-demo-password';
