import { expect, test } from '@playwright/test';

test('1 logged-out home shows the brand and the Home module of mfe_entry', async ({
  page,
}) => {
  await page.goto('/home');
  await expect(page.getByText('Funglr').first()).toBeVisible();
  await expect(page.locator('[data-remote="mfe_entry/Home"]')).toBeVisible();
});

test('1 a direct load and a reload of a nested path return the shell', async ({
  page,
}) => {
  const response = await page.goto('/compose/text');
  expect(response?.status()).toBe(200);
  await expect(page.getByText('Funglr').first()).toBeVisible();
  const reloaded = await page.reload();
  expect(reloaded?.status()).toBe(200);
  await expect(page.getByText('Funglr').first()).toBeVisible();
});
