// Test fixtures built only through the @funglr/shared public API.
import { addComment, createPost, createUser, setSession } from '@funglr/shared';
import type { Comment, Post, User } from '@funglr/shared';

let counter = 0;

export async function makeUser(firstName: string): Promise<User> {
  counter += 1;
  return createUser({
    firstName,
    lastName: 'Tester',
    email: `${firstName.toLowerCase()}-${counter}@example.com`,
    password: 'secret-password',
  });
}

export function makeTextPost(author: User): Promise<Post> {
  return createPost({
    authorId: author.id,
    kind: 'text',
    title: 'Hello title',
    subject: 'A subject',
    body: 'Some body text',
  });
}

export function signIn(user: User): void {
  setSession(user.id);
}

// Comments get distinct createdAt values so the order is the write order.
export async function addInOrder(
  post: Post,
  entries: ReadonlyArray<readonly [User, string]>,
): Promise<Comment[]> {
  const added: Comment[] = [];
  for (const [author, body] of entries) {
    added.push(await addComment(post.id, author.id, body));
    await new Promise(resolve => setTimeout(resolve, 5));
  }
  return added;
}
