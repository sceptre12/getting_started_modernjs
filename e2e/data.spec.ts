// The Data paragraph of brief section 3: storage capacity (20 posts with 1 MB
// files), no requests beyond the app's own host, and a fresh profile that
// starts empty. Everything is made through the real screens.
import { URL } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import {
  card,
  logOut,
  maxImage,
  newUser,
  pngFile,
  readStore,
  signUp,
  wavFile,
} from './support';

const EMPTY_TEXT = 'Your feed is empty. Follow people or write a post.';
const submitCompose = async (page: Page) => {
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
};

test('19 storage holds at least 20 posts with 1 MB files', async ({
  page,
}, testInfo) => {
  test.setTimeout(240_000);
  await signUp(page, newUser(testInfo));
  const started = Date.now();
  for (let n = 1; n <= 20; n += 1) {
    await page.goto('/compose/image');
    await page.getByLabel('Title').fill(`Big ${n}`);
    await page.getByLabel('Subject').fill(`Big subject ${n}`);
    await page.getByLabel('Image file').setInputFiles(maxImage(`big-${n}.png`));
    await submitCompose(page);
  }
  testInfo.annotations.push({
    type: 'capacity-seconds',
    description: String((Date.now() - started) / 1000),
  });
  await page.getByRole('link', { name: 'Profile page' }).click();
  await page.reload();
  const cards = page.getByRole('article');
  await expect(cards).toHaveCount(20);
  await expect(cards.locator('img')).toHaveCount(20);
  for (let n = 1; n <= 20; n += 1) {
    await expect(card(page, `Big ${n}`).locator('img')).toBeVisible();
  }
  const files = await readStore(page, 'files');
  expect(files).toHaveLength(20);
});

test('35 the app makes no requests except to its own host', async ({
  page,
  baseURL,
}, testInfo) => {
  const { origin } = new URL(baseURL as string);
  const outside: string[] = [];
  let seen = 0;
  page.on('request', request => {
    const url = request.url();
    if (url.startsWith('data:') || url.startsWith('blob:')) {
      return;
    }
    seen += 1;
    if (new URL(url).origin !== origin) {
      outside.push(url);
    }
  });

  const author = newUser(testInfo, 1);
  const fan = newUser(testInfo, 2);
  const authorId = await signUp(page, author);
  await page.goto('/compose/text');
  await page.getByLabel('Title').fill('Flow text');
  await page.getByLabel('Subject').fill('Subject');
  await page.getByLabel('Body').fill('Body');
  await submitCompose(page);
  await page.goto('/compose/image');
  await page.getByLabel('Title').fill('Flow image');
  await page.getByLabel('Subject').fill('Subject');
  await page.getByLabel('Image file').setInputFiles(pngFile());
  await submitCompose(page);
  await page.goto('/compose/audio');
  await page.getByLabel('Title').fill('Flow audio');
  await page.getByLabel('Subject').fill('Subject');
  await page.getByLabel('Audio file').setInputFiles(wavFile());
  await submitCompose(page);
  await logOut(page);

  await signUp(page, fan);
  await page.goto(`/user/${authorId}`);
  const target = card(page, 'Flow text');
  await target.getByRole('button', { name: 'Like' }).click();
  await expect(target.getByRole('button', { name: 'Like' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await target.getByRole('button', { name: 'Reblog' }).click();
  await expect(target.getByRole('button', { name: 'Reblog' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await target.getByLabel('Write a reply...').fill('Nice post');
  await target.getByRole('button', { name: 'Submit' }).click();
  await expect(target.getByText('Nice post')).toBeVisible();
  await page.getByRole('button', { name: 'Follow', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Unfollow', exact: true }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'User Dashboard' }).click();
  await expect(card(page, 'Flow image').locator('img')).toBeVisible();
  await expect(card(page, 'Flow audio').locator('audio')).toHaveCount(1);
  await page.getByRole('link', { name: 'Flow text' }).first().click();
  await expect(page).toHaveURL(/\/post\/[^/]+$/);
  await page.getByRole('link', { name: 'People' }).click();
  await expect(page).toHaveURL(/\/people$/);
  await logOut(page);
  await page.waitForLoadState('networkidle');

  expect(seen).toBeGreaterThan(0);
  expect(outside).toEqual([]);
});

test('33 a fresh profile starts empty', async ({ page }, testInfo) => {
  await signUp(page, newUser(testInfo));
  expect(await readStore(page, 'users')).toHaveLength(1);
  expect(await readStore(page, 'posts')).toHaveLength(0);
  await page.getByRole('link', { name: 'People' }).click();
  await expect(page).toHaveURL(/\/people$/);
  await expect(page.getByRole('button', { name: 'Follow' })).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(0);
  await page.getByRole('link', { name: 'User Dashboard' }).click();
  await expect(page.getByText(EMPTY_TEXT)).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(0);
});
