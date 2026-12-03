// Behaviours owned by mfe-people: 30, 31, 32, plus the "completed by" parts of
// 7, 9 and 12 (the profile page shows the user's name). Nothing here asserts
// on post cards: the posts remote is not merged when this file lands.
import { expect, test, type Page } from '@playwright/test';
import {
  logIn,
  logOut,
  newUser,
  openOwnProfile,
  signUp,
  type TestUser,
} from './support';

const fullName = (u: TestUser) => `${u.firstName} ${u.lastName}`;

const heading = (page: Page, u: TestUser) =>
  page.getByRole('heading', { name: fullName(u), exact: true });

test('07 profile name and people list render after a reload', async ({
  page,
}, testInfo) => {
  const me = newUser(testInfo, 1);
  const other = newUser(testInfo, 2);
  await signUp(page, other);
  await logOut(page);
  await signUp(page, me);
  await page.reload();
  await expect(heading(page, me)).toBeVisible();
  await page.getByRole('link', { name: 'People', exact: true }).click();
  await expect(page).toHaveURL(/\/people$/);
  await page.reload();
  await expect(page).toHaveURL(/\/people$/);
  await expect(
    page.getByRole('link', { name: fullName(other), exact: true }),
  ).toBeVisible();
});

test('09 signup lands on a profile showing the new full name', async ({
  page,
}, testInfo) => {
  const me = newUser(testInfo, 1);
  await signUp(page, me);
  await expect(heading(page, me)).toBeVisible();
});

test('12 login lands on the own profile showing the full name', async ({
  page,
}, testInfo) => {
  const me = newUser(testInfo, 1);
  const id = await signUp(page, me);
  await logOut(page);
  expect(await logIn(page, me)).toBe(id);
  await expect(heading(page, me)).toBeVisible();
});

test('30 profile shows full name and follower and following counts', async ({
  page,
}, testInfo) => {
  const a = newUser(testInfo, 1);
  const b = newUser(testInfo, 2);
  await signUp(page, a);
  await logOut(page);
  await signUp(page, b);
  await expect(heading(page, b)).toBeVisible();
  await expect(page.getByText('0 followers')).toBeVisible();
  await expect(page.getByText('0 following')).toBeVisible();
  await page.getByRole('link', { name: 'People', exact: true }).click();
  await page.getByRole('link', { name: fullName(a), exact: true }).click();
  await expect(heading(page, a)).toBeVisible();
  await page.getByRole('button', { name: 'Follow', exact: true }).click();
  await expect(page.getByText('1 followers')).toBeVisible();
  await openOwnProfile(page);
  await expect(page.getByText('1 following')).toBeVisible();
  await expect(page.getByText('0 followers')).toBeVisible();
});

test('31 Follow and Unfollow toggle with counts at once and after reload', async ({
  page,
}, testInfo) => {
  const a = newUser(testInfo, 1);
  const b = newUser(testInfo, 2);
  const idA = await signUp(page, a);
  await logOut(page);
  await signUp(page, b);
  await page.goto(`/user/${idA}`);
  await expect(heading(page, a)).toBeVisible();
  const follow = page.getByRole('button', { name: 'Follow', exact: true });
  const unfollow = page.getByRole('button', { name: 'Unfollow', exact: true });
  await expect(page.getByText('0 followers')).toBeVisible();
  await follow.click();
  await expect(unfollow).toBeVisible();
  await expect(page.getByText('1 followers')).toBeVisible();
  await page.reload();
  await expect(unfollow).toBeVisible();
  await expect(page.getByText('1 followers')).toBeVisible();
  await unfollow.click();
  await expect(follow).toBeVisible();
  await expect(page.getByText('0 followers')).toBeVisible();
  await page.reload();
  await expect(follow).toBeVisible();
  await expect(page.getByText('0 followers')).toBeVisible();
});

test('31 there is no Follow button on your own profile', async ({
  page,
}, testInfo) => {
  const me = newUser(testInfo, 1);
  await signUp(page, me);
  await expect(heading(page, me)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Follow' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Unfollow' })).toHaveCount(0);
});

test('32 people lists every other user, linking to profiles, with Follow/Unfollow', async ({
  page,
}, testInfo) => {
  const a = newUser(testInfo, 1);
  const b = newUser(testInfo, 2);
  const c = newUser(testInfo, 3);
  const idA = await signUp(page, a);
  await logOut(page);
  await signUp(page, b);
  await logOut(page);
  await signUp(page, c);
  await page.getByRole('link', { name: 'People', exact: true }).click();
  await expect(page).toHaveURL(/\/people$/);
  const rowA = page.getByRole('listitem').filter({
    has: page.getByRole('link', { name: fullName(a), exact: true }),
  });
  const rowB = page.getByRole('listitem').filter({
    has: page.getByRole('link', { name: fullName(b), exact: true }),
  });
  await expect(rowA).toHaveCount(1);
  await expect(rowB).toHaveCount(1);
  await expect(
    page.getByRole('link', { name: fullName(c), exact: true }),
  ).toHaveCount(0);
  await rowA.getByRole('button', { name: 'Follow', exact: true }).click();
  await expect(
    rowA.getByRole('button', { name: 'Unfollow', exact: true }),
  ).toBeVisible();
  await expect(
    rowB.getByRole('button', { name: 'Follow', exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    rowA.getByRole('button', { name: 'Unfollow', exact: true }),
  ).toBeVisible();
  await rowA.getByRole('button', { name: 'Unfollow', exact: true }).click();
  await expect(
    rowA.getByRole('button', { name: 'Follow', exact: true }),
  ).toBeVisible();
  await rowA.getByRole('link', { name: fullName(a), exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/user/${idA}$`));
  await expect(heading(page, a)).toBeVisible();
});
