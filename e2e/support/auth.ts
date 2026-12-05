import { expect, Page } from '@playwright/test';

export interface TestUser {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

let counter = 0;

// A user whose email is unique per call (fresh context per test still needs a
// unique name inside one test that signs up several users).
export function uniqueUser(label = 'user'): TestUser {
  counter += 1;
  const stamp = `${Date.now().toString(36)}${counter}`;
  return {
    firstName: `First${label}`,
    lastName: `Last${stamp}`,
    email: `${label}-${stamp}@example.test`,
    password: 'Passw0rd!x',
  };
}

export async function signUp(page: Page, user: TestUser): Promise<void> {
  await page.goto('/signup');
  const form = page.locator('form');
  await form.getByLabel('First Name').fill(user.firstName);
  await form.getByLabel('Last Name').fill(user.lastName);
  await form.getByLabel('Email address').fill(user.email);
  await form.getByLabel('Password').fill(user.password);
  await form.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/user\/[^/]+$/);
}

export async function logIn(
  page: Page,
  user: Pick<TestUser, 'email' | 'password'>,
): Promise<void> {
  await page.goto('/login');
  const form = page.locator('form');
  await form.getByLabel('Email address').fill(user.email);
  await form.getByLabel('Password').fill(user.password);
  await form.getByRole('button', { name: 'Submit' }).click();
}

export async function logOut(page: Page): Promise<void> {
  await page
    .getByRole('navigation')
    .getByRole('button', { name: 'Log Out' })
    .click();
  await expect(page).toHaveURL(/\/home$/);
}
