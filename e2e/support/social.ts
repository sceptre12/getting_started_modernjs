import { expect, Locator, Page } from '@playwright/test';

// A People row: a listitem holding the full-name link and the Follow button (AN-7).
export function personRow(page: Page, fullName: string): Locator {
  return page.getByRole('listitem').filter({
    has: page.getByRole('link', { name: fullName }),
  });
}

export async function follow(page: Page, fullName: string): Promise<void> {
  await page.goto('/people');
  const row = personRow(page, fullName);
  await row.getByRole('button', { name: 'Follow', exact: true }).click();
  await expect(
    row.getByRole('button', { name: 'Unfollow', exact: true }),
  ).toBeVisible();
}

export async function unfollow(page: Page, fullName: string): Promise<void> {
  await page.goto('/people');
  const row = personRow(page, fullName);
  await row.getByRole('button', { name: 'Unfollow', exact: true }).click();
  await expect(
    row.getByRole('button', { name: 'Follow', exact: true }),
  ).toBeVisible();
}

// Like and Reblog are buttons with aria-pressed, scoped to the post card.
export async function like(card: Locator): Promise<void> {
  await card.getByRole('button', { name: 'Like' }).click();
  await expect(card.getByRole('button', { name: 'Like' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
}

export async function reblog(card: Locator): Promise<void> {
  await card.getByRole('button', { name: 'Reblog' }).click();
  await expect(card.getByRole('button', { name: 'Reblog' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
}

export async function comment(card: Locator, body: string): Promise<void> {
  await card.getByLabel('Write a reply...').fill(body);
  await card.getByRole('button', { name: 'Submit' }).click();
  await expect(card.getByText(body)).toBeVisible();
}
