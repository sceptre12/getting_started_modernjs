import { expect, test } from '@playwright/test';

// The removed brand and /home assertions land later: the logged-out home assertions in st3 and the full shell
// assertions in st9 (contracts/ui-names.md lines 14-15 and 22; test-plan.md line 19).
test('1 logged-out home shows the brand and the Home module of mfe_entry', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByText('Funglr').first()).toBeVisible();
  await expect(page.locator('[data-remote="mfe_entry/Home"]')).toBeVisible();
});

test('1 server answers 200 with the host HTML on a direct load and on a reload of a nested path', async ({
  page,
}) => {
  const response = await page.goto('/compose/text');
  expect(response?.status()).toBe(200);
  await expect(page.locator('#root')).not.toBeEmpty();
  const reloaded = await page.reload();
  expect(reloaded?.status()).toBe(200);
  await expect(page.locator('#root')).not.toBeEmpty();
});
