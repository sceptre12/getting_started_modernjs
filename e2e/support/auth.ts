import { URL } from 'node:url';
import {
  expect,
  type Locator,
  type Page,
  type TestInfo,
} from '@playwright/test';

export type TestUser = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

/**
 * A fresh user with a unique email for this test:
 * `u-<testInfo.testId>-<n>@test.funglr`. Pass `n` to make several users.
 */
export function newUser(
  testInfo: TestInfo,
  n = 1,
  overrides: Partial<TestUser> = {},
): TestUser {
  return {
    firstName: `First${n}`,
    lastName: `Last${n}`,
    email: `u-${testInfo.testId}-${n}@test.funglr`,
    password: `pw-${n}-secret`,
    ...overrides,
  };
}

/** The user id in a `/user/<id>` URL, or null when the URL is not a profile. */
export function userIdFromUrl(url: string): string | null {
  const match = /\/user\/([^/?#]+)/.exec(new URL(url).pathname);
  return match ? decodeURIComponent(match[1]) : null;
}

/** Sign up through the real form; ends on the new user's profile (9). */
export async function signUp(page: Page, user: TestUser): Promise<string> {
  await page.goto('/signup');
  await page.getByLabel('First Name').fill(user.firstName);
  await page.getByLabel('Last Name').fill(user.lastName);
  await page.getByLabel('Email address').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/user\/[^/]+$/);
  return userIdFromUrl(page.url()) as string;
}

/** Log in through the real form; ends on the user's profile (12). */
export async function logIn(page: Page, user: TestUser): Promise<string> {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/user\/[^/]+$/);
  return userIdFromUrl(page.url()) as string;
}

/** Click Log Out in the nav; ends on `/home` with the logged-out nav (13). */
export async function logOut(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Log Out' }).click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByRole('link', { name: 'Login' })).toBeVisible();
}

/** Click the nav's "Profile page" link; resolves to the own profile's user id. */
export async function openOwnProfile(page: Page): Promise<string> {
  await page.getByRole('link', { name: 'Profile page' }).click();
  await expect(page).toHaveURL(/\/user\/[^/]+$/);
  return userIdFromUrl(page.url()) as string;
}

/**
 * The post card whose heading is `title`: an `article` with that heading.
 * Scope every card action (Like, Reblog, Submit, ...) to the returned locator.
 */
export function card(page: Page, title: string): Locator {
  return page.getByRole('article').filter({
    has: page.getByRole('heading', { name: title, exact: true }),
  });
}
