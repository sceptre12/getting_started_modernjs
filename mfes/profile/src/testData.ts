// Test fixtures built only through the @funglr/shared public API.
import { createPost, createUser, setReblog, setSession } from '@funglr/shared';
import type { Post, User } from '@funglr/shared';
import { vi } from 'vitest';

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

// Runs one write with the clock pinned, so list order and ties are exact.
export async function atTime<T>(time: number, write: () => Promise<T>) {
  const spy = vi.spyOn(Date, 'now').mockReturnValue(time);
  try {
    return await write();
  } finally {
    spy.mockRestore();
  }
}

export function makeTextPost(
  author: User,
  title: string,
  time: number,
): Promise<Post> {
  return atTime(time, () =>
    createPost({
      authorId: author.id,
      kind: 'text',
      title,
      subject: 'A subject',
      body: 'Some body text',
    }),
  );
}

export function reblog(post: Post, user: User, time: number): Promise<void> {
  return atTime(time, () => setReblog(post.id, user.id, true));
}

export function signIn(user: User): void {
  setSession(user.id);
}
