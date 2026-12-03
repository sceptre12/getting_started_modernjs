import { expect, test } from '@playwright/test';
import { callShared } from '../helpers/shared';

test('two remotes read one counter of @funglr/shared and no hook error appears', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('console', message => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  page.on('pageerror', error => errors.push(error.message));

  await page.goto('/__probe');
  const entry = page.locator('[data-remote="mfe_entry/Home"] [data-counter]');
  const compose = page.locator(
    '[data-remote="mfe_compose/ComposeBar"] [data-counter]',
  );
  await expect(entry).toBeVisible();
  await expect(compose).toBeVisible();

  await page.getByRole('button', { name: 'increment shared counter' }).click();
  await page.getByRole('button', { name: 'increment shared counter' }).click();
  await expect(page.getByTestId('shell-counter')).toHaveText('2');
  await expect(entry).toHaveText('2');
  await expect(compose).toHaveText('2');

  // the shared module reached through the federation share scope is the same instance
  expect(await callShared<number>(page, 'getCounter')).toBe(2);
  await callShared<number>(page, 'incrementCounter');
  await expect(entry).toHaveText('3');
  await expect(compose).toHaveText('3');

  expect(errors.filter(text => /invalid hook call|hooks/i.test(text))).toEqual(
    [],
  );
});
