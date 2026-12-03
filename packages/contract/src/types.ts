// Entities of the Funglr data contract (architecture section 4).

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  /** Lower-cased. */
  email: string;
  /** 16 random bytes, hex. */
  salt: string;
  /** hex(SHA-256(salt + ':' + password)); the plain password is never stored. */
  passwordHash: string;
  createdAt: number;
}

export interface Session {
  userId: string;
  startedAt: number;
}

export type PostKind = 'text' | 'image' | 'audio';

export interface Post {
  id: string;
  authorId: string;
  kind: PostKind;
  title: string;
  subject: string;
  body?: string;
  /** Id in the `files` store (image and audio posts). */
  fileId?: string;
  createdAt: number;
}

export interface StoredFile {
  id: string;
  postId: string;
  name: string;
  mime: string;
  size: number;
  data: ArrayBuffer;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  body: string;
  createdAt: number;
}

/** id = postId + ':' + userId */
export interface Like {
  id: string;
  postId: string;
  userId: string;
  createdAt: number;
}

/** id = postId + ':' + userId */
export interface Reblog {
  id: string;
  postId: string;
  userId: string;
  createdAt: number;
}

/** id = followerId + '>' + followeeId */
export interface Follow {
  id: string;
  followerId: string;
  followeeId: string;
  createdAt: number;
}

/** One item of a feed or profile: a post at the post's time, or a reblog at the reblog's time. */
export interface TimelineItem {
  post: Post;
  rebloggedBy?: User;
  at: number;
}

/** Record type of every IndexedDB object store. */
export interface StoreRecords {
  users: User;
  posts: Post;
  files: StoredFile;
  comments: Comment;
  likes: Like;
  reblogs: Reblog;
  follows: Follow;
}

export type StoreName = keyof StoreRecords;

/** Indexes of every store (index name = the indexed field). */
export interface StoreIndexes {
  users: 'email';
  posts: 'authorId' | 'createdAt';
  files: never;
  comments: 'postId';
  likes: 'postId' | 'userId';
  reblogs: 'postId' | 'userId';
  follows: 'followerId' | 'followeeId';
}

export type IndexName<S extends StoreName> = StoreIndexes[S];

/** What a change event can name: a store, or the session. */
export type ChangeTopic = StoreName | 'session';
