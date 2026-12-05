import { expect, test } from '@playwright/test';

// Fixture for the spec guard and `playwright test --list`; it opens no page and
// is selected by playwright.config.ts only while no e2e/*.spec.ts exists.
test('1 clean fixture spec has no banned token', async () => {
  expect(1 + 1).toBe(2);
});
