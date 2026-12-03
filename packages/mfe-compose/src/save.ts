// Saves one post (and its file) in a single transaction (behaviour 20).
import {
  newId,
  put,
  stamp,
  tx,
  type Post,
  type PostKind,
  type StoredFile,
} from '@funglr/contract';
import { acceptedMime, KIND_RULES } from './rules';

export interface NewPost {
  authorId: string;
  kind: PostKind;
  title: string;
  subject: string;
  body: string;
  file: File | null;
}

function readBytes(file: File): Promise<ArrayBuffer> {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new window.FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

/** Write the post and its file together; the contract then announces the change. */
export async function savePost(input: NewPost): Promise<Post> {
  const rules = KIND_RULES[input.kind];
  const postId = newId();
  const post: Post = {
    id: postId,
    authorId: input.authorId,
    kind: input.kind,
    title: input.title.trim(),
    subject: input.subject.trim(),
    createdAt: stamp(),
  };
  if (rules.body !== 'none' && input.body.trim()) {
    post.body = input.body.trim();
  }
  let stored: StoredFile | undefined;
  if (rules.file !== null && input.file) {
    const mime = acceptedMime(rules.file, input.file);
    if (!mime) {
      throw new Error('file type not accepted');
    }
    stored = {
      id: newId(),
      postId,
      name: input.file.name,
      mime,
      size: input.file.size,
      data: await readBytes(input.file),
    };
    post.fileId = stored.id;
  }
  await tx(['posts', 'files'], 'readwrite', async t => {
    const writes: Promise<unknown>[] = [put('posts', post, t)];
    if (stored) {
      writes.push(put('files', stored, t));
    }
    await Promise.all(writes);
  });
  return post;
}
