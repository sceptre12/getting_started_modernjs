// Posts (DM-6, DM-7, DM-11, ST-7).
import { transact } from './db';
import { ForbiddenActionError, NotFoundError, ValidationError } from './errors';
import { newId } from './ids';
import { newestFirst } from './sort';
import type {
  Comment,
  Like,
  NewPostInput,
  Post,
  PostFile,
  Reblog,
  User,
} from './types';
import { validateFile } from './validators';

function buildFile(file: File, kind: 'image' | 'audio'): PostFile {
  const checked = validateFile(file, kind);
  if (!checked.ok) {
    throw new ValidationError(`File refused: ${checked.reason}`);
  }
  return {
    name: file.name,
    mimeType: checked.mimeType,
    size: file.size,
    data: new Blob([file], { type: checked.mimeType }),
  };
}

export async function createPost(input: NewPostInput): Promise<Post> {
  const title = input.title.trim();
  const subject = input.subject.trim();
  const body =
    input.body !== undefined && input.body.trim() !== ''
      ? input.body
      : undefined;
  if (!title || !subject) {
    throw new ValidationError('Title and subject are required');
  }
  const post: Post = {
    id: newId(),
    authorId: input.authorId,
    kind: input.kind,
    title,
    subject,
    createdAt: Date.now(),
  };
  if (input.kind === 'text') {
    if (body === undefined) {
      throw new ValidationError('Body is required');
    }
    post.body = body;
  } else {
    if (!input.file) {
      throw new ValidationError('File is required');
    }
    post.file = buildFile(input.file, input.kind);
    if (body !== undefined) {
      post.body = body;
    }
  }
  await transact(['users', 'posts'], 'readwrite', async ctx => {
    if (!(await ctx.get<User>('users', post.authorId))) {
      throw new NotFoundError('User');
    }
    await ctx.put('posts', post);
  });
  return post;
}

export function getPost(id: string): Promise<Post | undefined> {
  return transact(['posts'], 'readonly', ctx => ctx.get<Post>('posts', id));
}

// One transaction removes the post and every comment, like and reblog of it.
export async function deletePost(
  id: string,
  actingUserId: string,
): Promise<void> {
  await transact(
    ['posts', 'comments', 'likes', 'reblogs'],
    'readwrite',
    async ctx => {
      const post = await ctx.get<Post>('posts', id);
      if (!post) {
        throw new NotFoundError('Post');
      }
      if (post.authorId !== actingUserId) {
        throw new ForbiddenActionError('Only the author may delete a post');
      }
      const comments = await ctx.getAllByIndex<Comment>(
        'comments',
        'postId',
        id,
      );
      const likes = await ctx.getAllByIndex<Like>('likes', 'postId', id);
      const reblogs = await ctx.getAllByIndex<Reblog>('reblogs', 'postId', id);
      for (const row of comments) {
        await ctx.remove('comments', row.id);
      }
      for (const row of likes) {
        await ctx.remove('likes', row.id);
      }
      for (const row of reblogs) {
        await ctx.remove('reblogs', row.id);
      }
      await ctx.remove('posts', id);
    },
  );
}

export async function listPosts(): Promise<Post[]> {
  const rows = await transact(['posts'], 'readonly', ctx =>
    ctx.getAll<Post>('posts'),
  );
  return newestFirst(rows, post => post.createdAt);
}

export async function listPostsByAuthor(userId: string): Promise<Post[]> {
  const rows = await transact(['posts'], 'readonly', ctx =>
    ctx.getAllByIndex<Post>('posts', 'authorId', userId),
  );
  return newestFirst(rows, post => post.createdAt);
}
