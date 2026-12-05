import { createPost, createUser, setSession } from '@funglr/shared';
import type { Post, User } from '@funglr/shared';

let counter = 0;

export async function makeUser(first: string): Promise<User> {
  counter += 1;
  return createUser({
    firstName: first,
    lastName: 'Tester',
    email: `${first.toLowerCase()}${counter}@example.com`,
    password: 'secret-password',
  });
}

export async function signInAs(first: string): Promise<User> {
  const user = await makeUser(first);
  setSession(user.id);
  return user;
}

export function makeTextPost(author: User, title: string): Promise<Post> {
  return createPost({
    authorId: author.id,
    kind: 'text',
    title,
    subject: 'Subject',
    body: 'Body',
  });
}
