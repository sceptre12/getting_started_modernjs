import type { StoreName } from './constants';

export type PostKind = 'text' | 'image' | 'audio';
export type FileKind = 'image' | 'audio';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  createdAt: number;
}

export interface PostFile {
  name: string;
  mimeType: string;
  size: number;
  data: Blob;
}

export interface Post {
  id: string;
  authorId: string;
  kind: PostKind;
  title: string;
  subject: string;
  body?: string;
  file?: PostFile;
  createdAt: number;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  body: string;
  createdAt: number;
}

export interface Like {
  id: string;
  postId: string;
  userId: string;
  createdAt: number;
}

export interface Reblog {
  id: string;
  postId: string;
  userId: string;
  createdAt: number;
}

export interface Follow {
  id: string;
  followerId: string;
  followeeId: string;
  createdAt: number;
}

export type Session = { userId: string };

export type FeedItem =
  | { id: string; kind: 'post'; postId: string; at: number }
  | {
      id: string;
      kind: 'reblog';
      postId: string;
      rebloggerId: string;
      at: number;
    };

export interface DataChangedDetail {
  store: StoreName;
  op: 'put' | 'delete';
  id: string;
}

export interface SessionChangedDetail {
  userId: string | null;
}

export interface NewUserInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface NewPostInput {
  authorId: string;
  kind: PostKind;
  title: string;
  subject: string;
  body?: string;
  file?: File;
}

export type FileValidation =
  | { ok: true; mimeType: string }
  | { ok: false; reason: 'too-large' | 'bad-type' };

// Props of the exposed components (contracts/mfe-interface.md MF-3).
export type ComposeBarProps = Record<string, never>;
export interface PostCardProps {
  postId: string;
  rebloggedByUserId?: string;
  expanded?: boolean;
}
export interface CommentsProps {
  postId: string;
  expanded?: boolean;
}
