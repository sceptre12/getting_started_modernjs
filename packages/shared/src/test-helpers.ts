import { createPost, createUser } from './index';
import type { Post, User } from './index';

let counter = 0;

export async function makeUser(label?: string): Promise<User> {
  counter += 1;
  const name = label || `user${counter}`;
  return createUser({
    firstName: name,
    lastName: 'Tester',
    email: `${name}-${counter}@example.com`,
    password: 'secret-password',
  });
}

export function makeFile(name: string, size: number, type: string): File {
  return new File([new Uint8Array(size)], name, { type });
}

export function makeTextPost(author: User, title = 'Title'): Promise<Post> {
  return createPost({
    authorId: author.id,
    kind: 'text',
    title,
    subject: 'Subject',
    body: 'Body',
  });
}
