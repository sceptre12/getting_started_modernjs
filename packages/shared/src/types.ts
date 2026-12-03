export type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  createdAt: number;
};
export type PostKind = 'text' | 'image' | 'audio';
export type PostFile = { name: string; mime: string; size: number; blob: Blob };
export type Post = {
  id: string;
  kind: PostKind;
  authorId: string;
  title: string;
  subject: string;
  body: string;
  file?: PostFile;
  createdAt: number;
};
export type Comment = {
  id: string;
  postId: string;
  authorId: string;
  body: string;
  createdAt: number;
};
export type Like = {
  id: string;
  postId: string;
  userId: string;
  createdAt: number;
};
export type Reblog = {
  id: string;
  postId: string;
  userId: string;
  createdAt: number;
};
export type Follow = {
  id: string;
  followerId: string;
  followeeId: string;
  createdAt: number;
};
export type FeedItem = { post: Post; rebloggedBy?: string; at: number };

export type StoreName =
  | 'users'
  | 'posts'
  | 'comments'
  | 'likes'
  | 'reblogs'
  | 'follows';

export const MAX_FILE_BYTES = 1048576;
export const IMAGE_MIMES = ['image/png', 'image/jpeg', 'image/gif'] as const;
export const AUDIO_MIMES = ['audio/mpeg', 'audio/wav', 'audio/ogg'] as const;
