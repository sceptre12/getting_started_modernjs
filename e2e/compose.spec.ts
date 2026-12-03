import { Buffer } from 'node:buffer';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { callShared } from './helpers/shared';

// Behaviours 15-20 of mfe_compose (contracts/ui-names.md, contracts/data-model.md).
//
// Setup-only seeding (never the action under test): `callShared` calls `createUser` and `setSession`
// of `@funglr/shared` in page context to sign a user in, and `listPostsByAuthor` to read stored posts
// back for an assertion. Every compose action (clicks, typing, file choice, Submit, Cancel) is a real
// Playwright locator action. The base URL comes from E2E_BASE_URL (playwright.config.ts), never a port.

const MAX_FILE_BYTES = 1048576;
const NEAR_1_MB = 1048000;
const TYPE_REFUSAL = 'File type is not allowed';
const SIZE_REFUSAL = 'File is larger than 1 MB';

type StoredPost = { title: string; kind: string };

function uniqueId(): string {
  return `${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
}

/** Loads a federated route, then signs a fresh user in through `@funglr/shared`. Returns the user id. */
async function signedInUser(page: Page): Promise<string> {
  await page.goto('/compose/text');
  await expect(page.locator('#root')).not.toBeEmpty();
  const user = await callShared<{ id: string } | string>(page, 'createUser', {
    firstName: 'Cora',
    lastName: 'Poster',
    email: `cora-${uniqueId()}@example.com`,
    password: 'compose-pass-1',
  });
  if (typeof user === 'string') {
    throw new Error(`createUser refused the seed user: ${user}`);
  }
  await callShared(page, 'setSession', user.id);
  return user.id;
}

async function storedPosts(page: Page, userId: string): Promise<StoredPost[]> {
  return callShared<StoredPost[]>(page, 'listPostsByAuthor', userId);
}

function file(name: string, mimeType: string, bytes: number) {
  return { name, mimeType, buffer: Buffer.alloc(bytes, 1) };
}

async function fillCommon(page: Page, title: string): Promise<void> {
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Subject').fill('A subject line');
}

test('15 the compose bar opens the text, image and audio compose pages', async ({
  page,
}) => {
  await signedInUser(page);
  const targets = [
    { button: 'Text', path: '/compose/text', field: 'Body' },
    { button: 'Image', path: '/compose/image', field: 'Image file' },
    { button: 'Audio', path: '/compose/audio', field: 'Audio file' },
  ];
  for (const target of targets) {
    await page.goto('/dashboard');
    await page
      .getByRole('button', { name: target.button, exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`${target.path}$`));
    await expect(page.getByLabel(target.field)).toBeVisible();
  }
});

test('16 a text post needs Title, Subject and Body before Submit is enabled', async ({
  page,
}) => {
  await signedInUser(page);
  await page.goto('/compose/text');
  const submit = page.getByRole('button', { name: 'Submit' });
  await expect(submit).toBeDisabled();
  await page.getByLabel('Title').fill('A text title');
  await expect(submit).toBeDisabled();
  await page.getByLabel('Subject').fill('A subject line');
  await expect(submit).toBeDisabled();
  await page.getByLabel('Body').fill('Some body text');
  await expect(submit).toBeEnabled();
  await page.getByLabel('Title').fill('');
  await expect(submit).toBeDisabled();
});

test('17 an image post needs Title, Subject and an image file before Submit is enabled', async ({
  page,
}) => {
  await signedInUser(page);
  await page.goto('/compose/image');
  const submit = page.getByRole('button', { name: 'Submit' });
  await expect(submit).toBeDisabled();
  await fillCommon(page, 'An image title');
  await expect(submit).toBeDisabled();
  await page
    .getByLabel('Image file')
    .setInputFiles(file('small.png', 'image/png', 2048));
  await expect(submit).toBeEnabled();
});

test('18 an audio post needs Title, Subject and an audio file before Submit is enabled', async ({
  page,
}) => {
  await signedInUser(page);
  await page.goto('/compose/audio');
  const submit = page.getByRole('button', { name: 'Submit' });
  await expect(submit).toBeDisabled();
  await fillCommon(page, 'An audio title');
  await expect(submit).toBeDisabled();
  await page
    .getByLabel('Audio file')
    .setInputFiles(file('clip.mp3', 'audio/mpeg', 2048));
  // Body is optional for an audio post: Submit is enabled without it.
  await expect(page.getByLabel('Body')).toHaveValue('');
  await expect(submit).toBeEnabled();
});

test('17 a file whose type is not on the image list is refused', async ({
  page,
}) => {
  await signedInUser(page);
  await page.goto('/compose/image');
  await fillCommon(page, 'A wrong type image');
  await page
    .getByLabel('Image file')
    .setInputFiles(file('note.txt', 'text/plain', 2048));
  await expect(page.getByRole('alert')).toHaveText(TYPE_REFUSAL);
  await expect(page.getByRole('button', { name: 'Submit' })).toBeDisabled();
});

test('18 a file whose type is not on the audio list is refused', async ({
  page,
}) => {
  await signedInUser(page);
  await page.goto('/compose/audio');
  await fillCommon(page, 'A wrong type audio');
  await page
    .getByLabel('Audio file')
    .setInputFiles(file('doc.pdf', 'application/pdf', 2048));
  await expect(page.getByRole('alert')).toHaveText(TYPE_REFUSAL);
  await expect(page.getByRole('button', { name: 'Submit' })).toBeDisabled();
});

test('19 a file over 1 MB is refused with a message', async ({ page }) => {
  await signedInUser(page);
  await page.goto('/compose/image');
  await fillCommon(page, 'A too large image');
  await page
    .getByLabel('Image file')
    .setInputFiles(file('huge.png', 'image/png', MAX_FILE_BYTES + 1));
  await expect(page.getByRole('alert')).toHaveText(SIZE_REFUSAL);
  await expect(page.getByRole('button', { name: 'Submit' })).toBeDisabled();
});

test('19 twenty near-1 MB image posts are stored and survive reload', async ({
  page,
}) => {
  test.setTimeout(180000);
  const userId = await signedInUser(page);
  const titles = Array.from(
    { length: 20 },
    (_, index) => `Near 1 MB post ${String(index + 1).padStart(2, '0')}`,
  );
  for (const title of titles) {
    await page.goto('/compose/image');
    await fillCommon(page, title);
    await page
      .getByLabel('Image file')
      .setInputFiles(file('near-1mb.png', 'image/png', NEAR_1_MB));
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText(title).first()).toBeVisible();
  }
  await page.reload();
  await expect(page.getByText(titles[19]).first()).toBeVisible();
  const posts = await storedPosts(page, userId);
  expect(posts).toHaveLength(20);
  expect(posts.map(post => post.title).sort()).toEqual(titles);
});

test('20 Submit saves the post and lands on the dashboard with it first, Cancel saves nothing', async ({
  page,
}) => {
  const userId = await signedInUser(page);

  await page.goto('/compose/text');
  await fillCommon(page, 'Cancelled post');
  await page.getByLabel('Body').fill('This is never saved');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  expect(await storedPosts(page, userId)).toHaveLength(0);

  await page.goto('/compose/text');
  await fillCommon(page, 'First saved post');
  await page.getByLabel('Body').fill('Saved body one');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText('First saved post').first()).toBeVisible();

  await page.goto('/compose/text');
  await fillCommon(page, 'Second saved post');
  await page.getByLabel('Body').fill('Saved body two');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  const first = page.getByText('Second saved post').first();
  const second = page.getByText('First saved post').first();
  await expect(first).toBeVisible();
  await expect(second).toBeVisible();
  const [firstBox, secondBox] = [
    await first.boundingBox(),
    await second.boundingBox(),
  ];
  expect(firstBox?.y).toBeLessThan(secondBox?.y ?? 0);
  const posts = await storedPosts(page, userId);
  expect(posts.map(post => post.title).sort()).toEqual([
    'First saved post',
    'Second saved post',
  ]);
});
