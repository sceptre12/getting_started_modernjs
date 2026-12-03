// Behaviour 22, the part no single MFE spec can see: deleting a post removes
// it together with its likes, reblogs and comments, not just hides them.
// Everything is created through the real screens; the stored records are only
// read (never written) afterwards.
import { URL } from 'node:url';
import { expect, test } from '@playwright/test';
import {
  card,
  logIn,
  logOut,
  newUser,
  openOwnProfile,
  recordsOfPost,
  signUp,
} from './support';

test('22 deleting a post removes its likes, reblogs and comments with it', async ({
  page,
}, testInfo) => {
  const author = newUser(testInfo, 1);
  const fan = newUser(testInfo, 2);
  await signUp(page, author);
  await page.goto('/compose/text');
  await page.getByLabel('Title').fill('Gone with its notes');
  await page.getByLabel('Subject').fill('Subject');
  await page.getByLabel('Body').fill('Body');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  const authorId = await openOwnProfile(page);
  await logOut(page);

  await signUp(page, fan);
  await page.goto(`/user/${authorId}`);
  const target = card(page, 'Gone with its notes');
  await target.getByRole('link', { name: 'Gone with its notes' }).click();
  await expect(page).toHaveURL(/\/post\/[^/]+$/);
  const postId = new URL(page.url()).pathname.slice('/post/'.length);
  for (const name of ['Like', 'Reblog']) {
    await target.getByRole('button', { name }).click();
    await expect(target.getByRole('button', { name })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  }
  await target.getByLabel('Write a reply...').fill('a note that must go too');
  await target.getByRole('button', { name: 'Submit' }).click();
  await expect(target.getByText('a note that must go too')).toBeVisible();
  const before = await recordsOfPost(page, postId);
  expect(before).toEqual({ posts: 1, likes: 1, reblogs: 1, comments: 1 });
  await logOut(page);

  await logIn(page, author);
  await page.goto(`/post/${postId}`);
  await card(page, 'Gone with its notes')
    .getByRole('button', { name: 'Delete post' })
    .click();
  await expect(page.getByText('Post not found')).toBeVisible();
  expect(await recordsOfPost(page, postId)).toEqual({
    posts: 0,
    likes: 0,
    reblogs: 0,
    comments: 0,
  });
});
