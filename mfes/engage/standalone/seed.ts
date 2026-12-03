import {
  createPost,
  createUser,
  listPostsByAuthor,
  listUsers,
} from '@funglr/shared';

export const SEED_AUTHOR_EMAIL = 'seed.author@funglr.test';

/** Seeds one author and one post (once) and returns the post id. */
export async function seedPost(): Promise<string> {
  const users = await listUsers();
  let author = users.find(user => user.email === SEED_AUTHOR_EMAIL);
  if (!author) {
    const created = await createUser({
      firstName: 'Seed',
      lastName: 'Author',
      email: SEED_AUTHOR_EMAIL,
      password: 'seed-password',
    });
    if (created === 'EMAIL_IN_USE') {
      throw new Error('seed author email is taken');
    }
    author = created;
  }
  const [existing] = await listPostsByAuthor(author.id);
  if (existing) {
    return existing.id;
  }
  const post = await createPost({
    kind: 'text',
    authorId: author.id,
    title: 'Seeded post',
    subject: 'Engage',
    body: 'A post to like, reblog and comment on.',
  });
  return post.id;
}
