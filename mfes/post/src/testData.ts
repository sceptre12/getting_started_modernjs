// Test fixtures built only through the @funglr/shared public API.
import { createPost, createUser, setSession } from '@funglr/shared';
import type { Post, User } from '@funglr/shared';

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

export function makeTextPost(
  author: User,
  title = 'Hello title',
): Promise<Post> {
  return createPost({
    authorId: author.id,
    kind: 'text',
    title,
    subject: 'A subject',
    body: 'Some body text',
  });
}

export function makeImagePost(author: User): Promise<Post> {
  return createPost({
    authorId: author.id,
    kind: 'image',
    title: 'Image title',
    subject: 'Image subject',
    file: new File([new Uint8Array(10)], 'a.png', { type: 'image/png' }),
  });
}

export function makeAudioPost(author: User): Promise<Post> {
  return createPost({
    authorId: author.id,
    kind: 'audio',
    title: 'Audio title',
    subject: 'Audio subject',
    file: new File([new Uint8Array(10)], 'a.mp3', { type: 'audio/mpeg' }),
  });
}

export function signIn(user: User): void {
  setSession(user.id);
}
