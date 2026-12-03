import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { callShared } from './helpers/shared';

// Setup-only seeding (never the action under test): users, a post, comments and the session are written
// through @funglr/shared repository calls in page context (callShared reads the one shared instance from the
// federation share scope; no hook in any shipped bundle). The asserted actions (reading the card, the
// Delete post click) are real Playwright locator actions on /post/:postId. Measured so far: nothing (no browser
// run yet). The route is meant to be served by the standalone posts host and by the composed shell; the
// composed-shell run is st10's, so only the standalone host is claimed here.

type Seeded = { postId: string; authorId: string; viewerId: string };

type Entity = { id: string };

async function seedPost(
  page: Page,
  options: { comments: string[]; reactions?: boolean },
): Promise<Seeded> {
  // Load a federated app first (an unknown post id renders nothing but boots the share scope).
  await page.goto('/post/seed-bootstrap');
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const author = await callShared<Entity>(page, 'createUser', {
    firstName: 'Ada',
    lastName: 'Author',
    email: `ada-${stamp}@example.com`,
    password: 'secret-pass-1',
  });
  const viewer = await callShared<Entity>(page, 'createUser', {
    firstName: 'Vic',
    lastName: 'Viewer',
    email: `vic-${stamp}@example.com`,
    password: 'secret-pass-2',
  });
  const post = await callShared<Entity>(page, 'createPost', {
    kind: 'text',
    authorId: author.id,
    title: `Mushroom notes ${stamp}`,
    subject: 'Spores and soil',
    body: 'Chanterelles like damp moss.',
  });
  for (const body of options.comments) {
    await callShared(page, 'addComment', post.id, viewer.id, body);
  }
  if (options.reactions) {
    await callShared(page, 'toggleLike', post.id, viewer.id);
    await callShared(page, 'toggleReblog', post.id, viewer.id);
  }
  return { postId: post.id, authorId: author.id, viewerId: viewer.id };
}

async function openAs(
  page: Page,
  seeded: Seeded,
  userId: string,
): Promise<void> {
  await callShared(page, 'setSession', userId);
  await page.goto(`/post/${seeded.postId}`);
}

test('21 a post card shows title, subject, source, body and its notes count', async ({
  page,
}) => {
  const seeded = await seedPost(page, { comments: [] });
  await openAs(page, seeded, seeded.viewerId);

  const card = page.getByRole('article');
  await expect(card).toHaveCount(1);
  await expect(card.getByRole('heading')).toContainText('Mushroom notes');
  await expect(card.getByText('Spores and soil')).toBeVisible();
  await expect(card.getByText('Source Ada Author')).toBeVisible();
  await expect(card.getByText('Chanterelles like damp moss.')).toBeVisible();
  await expect(card.getByText('0 notes')).toBeVisible();
  await expect(card.getByRole('button', { name: 'Like' })).toBeVisible();
  await expect(card.getByRole('button', { name: 'Reblog' })).toBeVisible();
});

test('22 a user who is not the author sees no Delete post button', async ({
  page,
}) => {
  const seeded = await seedPost(page, { comments: [] });
  await openAs(page, seeded, seeded.viewerId);

  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Delete post' })).toHaveCount(
    0,
  );
});

test('22 the author deletes the post with Delete post and it is gone everywhere', async ({
  page,
}) => {
  const seeded = await seedPost(page, {
    comments: ['first reply'],
    reactions: true,
  });
  await openAs(page, seeded, seeded.authorId);

  const card = page.getByRole('article');
  await expect(card).toHaveCount(1);
  await expect(card.getByText('2 notes')).toBeVisible();
  await page.getByRole('button', { name: 'Delete post' }).click();
  await expect(card).toHaveCount(0);

  // After a reload the post page renders no card, and the stored post and its comments are gone.
  await page.reload();
  // The empty post page has no #root content to wait for, so retry the shared-store read until the share scope is ready.
  await expect(async () => {
    const stored = await callShared<Entity | null | undefined>(
      page,
      'getPost',
      seeded.postId,
    );
    expect(stored ?? null).toBeNull();
  }).toPass();
  await expect(card).toHaveCount(0);
  await expect(page.getByText('first reply')).toHaveCount(0);
  const comments = await callShared<Entity[]>(
    page,
    'listComments',
    seeded.postId,
  );
  expect(comments).toHaveLength(0);
  // The like and the reblog the viewer left on the post are removed with it.
  expect(
    await callShared<boolean>(page, 'isLiked', seeded.postId, seeded.viewerId),
  ).toBe(false);
  expect(
    await callShared<boolean>(
      page,
      'isReblogged',
      seeded.postId,
      seeded.viewerId,
    ),
  ).toBe(false);
  expect(await callShared<number>(page, 'notesCount', seeded.postId)).toBe(0);
});

test('34 the post page shows every comment open without a More comments button', async ({
  page,
}) => {
  const comments = [
    'comment one',
    'comment two',
    'comment three',
    'comment four',
    'comment five',
    'comment six',
  ];
  const seeded = await seedPost(page, { comments });
  await openAs(page, seeded, seeded.viewerId);

  await expect(page.getByRole('article')).toHaveCount(1);
  for (const body of comments) {
    await expect(page.getByText(body, { exact: true })).toBeVisible();
  }
  await expect(page.getByRole('button', { name: 'More comments' })).toHaveCount(
    0,
  );
});
