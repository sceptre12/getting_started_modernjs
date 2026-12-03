import {
  deleteRecord,
  getAll,
  getAllByIndex,
  getRecord,
  putRecord,
} from './db';
import { emitChange } from './events';
import {
  AUDIO_MIMES,
  IMAGE_MIMES,
  MAX_FILE_BYTES,
  type Comment,
  type Like,
  type Post,
  type PostFile,
  type PostKind,
  type Reblog,
  type StoreName,
} from './types';

const ALLOWED_MIMES: Record<PostKind, readonly string[]> = {
  text: [],
  image: IMAGE_MIMES,
  audio: AUDIO_MIMES,
};

export class FileValidationError extends Error {
  readonly code: 'MIME' | 'SIZE';

  constructor(code: 'MIME' | 'SIZE', message: string) {
    super(message);
    this.name = 'FileValidationError';
    this.code = code;
  }
}

export type CreatePostInput = {
  kind: PostKind;
  authorId: string;
  title: string;
  subject: string;
  body: string;
  file?: PostFile;
};

function validateFile(kind: PostKind, file: PostFile | undefined): void {
  if (!file) {
    return;
  }
  const allowed: readonly string[] = ALLOWED_MIMES[kind];
  if (!allowed.includes(file.mime)) {
    throw new FileValidationError(
      'MIME',
      `File type ${file.mime} is not allowed`,
    );
  }
  if (file.size > MAX_FILE_BYTES || file.blob.size > MAX_FILE_BYTES) {
    throw new FileValidationError('SIZE', 'File is larger than 1 MB');
  }
}

export async function createPost(input: CreatePostInput): Promise<Post> {
  validateFile(input.kind, input.file);
  const post: Post = {
    id: crypto.randomUUID(),
    kind: input.kind,
    authorId: input.authorId,
    title: input.title,
    subject: input.subject,
    body: input.body,
    ...(input.file ? { file: input.file } : {}),
    createdAt: Date.now(),
  };
  await putRecord('posts', post);
  emitChange({ store: 'posts', op: 'put', id: post.id });
  return post;
}

export async function getPost(id: string): Promise<Post | undefined> {
  return getRecord<Post>('posts', id);
}

export async function listPosts(): Promise<Post[]> {
  return getAll<Post>('posts');
}

export async function listPostsByAuthor(userId: string): Promise<Post[]> {
  return getAllByIndex<Post>('posts', 'authorId', userId);
}

async function removeDependents(
  store: 'comments' | 'likes' | 'reblogs',
  postId: string,
): Promise<void> {
  const rows = await getAllByIndex<Comment | Like | Reblog>(
    store,
    'postId',
    postId,
  );
  for (const row of rows) {
    await deleteRecord(store, row.id);
    emitChange({ store: store as StoreName, op: 'delete', id: row.id });
  }
}

export async function deletePost(id: string): Promise<void> {
  await removeDependents('comments', id);
  await removeDependents('likes', id);
  await removeDependents('reblogs', id);
  await deleteRecord('posts', id);
  emitChange({ store: 'posts', op: 'delete', id });
}
