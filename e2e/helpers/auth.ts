import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export type Credentials = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

/** Signs up through the UI (labels and buttons from contracts/ui-names.md). */
export async function signUp(page: Page, user: Credentials): Promise<void> {
  await page.goto('/signup');
  await page.getByLabel('First Name').fill(user.firstName);
  await page.getByLabel('Last Name').fill(user.lastName);
  await page.getByLabel('Email address').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/user\//);
}

/** Logs in through the UI. */
export async function logIn(
  page: Page,
  user: Pick<Credentials, 'email' | 'password'>,
): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/user\//);
}
