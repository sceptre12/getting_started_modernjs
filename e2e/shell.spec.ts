// Behaviours owned by the shell, as seen while logged out: 1, 2, 4, 6, 7.
// The MFEs are stubs while this file lands, so nothing here asserts on their
// content: only URLs, shell-owned content (brand, nav, footer) and the
// absence of the failure fallback.
import { URL } from 'node:url';
import { expect, test, type Page } from '@playwright/test';

const FAILED_TEXT = 'This part of Funglr failed to load';

const PUBLIC_PATHS = ['/home', '/about', '/contact'];
const LOGGED_OUT_ONLY_PATHS = ['/signup', '/login'];
const LOGGED_IN_ONLY_PATHS = [
  '/dashboard',
  '/compose/text',
  '/compose/image',
  '/compose/audio',
  '/user/some-user-id',
  '/people',
  '/post/some-post-id',
];
const UNKNOWN_PATHS = ['/', '/no/such/path', '/compose/xyz', '/user'];

const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });

function urlEndsWith(path: string): RegExp {
  return new RegExp(`${path.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}$`);
}

test('01 brand "Funglr" links to /home', async ({ page }) => {
  await page.goto('/about');
  await expect(page).toHaveURL(urlEndsWith('/about'));
  const brand = nav(page).getByRole('link', { name: 'Funglr', exact: true });
  await expect(brand).toHaveAttribute('href', '/home');
  await brand.click();
  await expect(page).toHaveURL(urlEndsWith('/home'));
});

test('02 logged-out nav shows Home, About, Contact, SignUp, Login only', async ({
  page,
}) => {
  await page.goto('/home');
  await expect(
    nav(page).getByRole('link', { name: 'Funglr', exact: true }),
  ).toHaveCount(1);
  for (const name of ['Home', 'About', 'Contact', 'SignUp', 'Login']) {
    await expect(
      nav(page).getByRole('link', { name, exact: true }),
    ).toBeVisible();
  }
  for (const name of ['Profile page', 'User Dashboard', 'People']) {
    await expect(
      nav(page).getByRole('link', { name, exact: true }),
    ).toHaveCount(0);
  }
  await expect(nav(page).getByRole('button', { name: 'Log Out' })).toHaveCount(
    0,
  );
});

test('02 logged-out nav links go to their pages', async ({ page }) => {
  await page.goto('/home');
  const targets: [string, string][] = [
    ['About', '/about'],
    ['Contact', '/contact'],
    ['SignUp', '/signup'],
    ['Login', '/login'],
    ['Home', '/home'],
  ];
  for (const [name, path] of targets) {
    await nav(page).getByRole('link', { name, exact: true }).click();
    await expect(page).toHaveURL(urlEndsWith(path));
  }
});

test('04 footer shows the copyright text when logged out', async ({ page }) => {
  for (const path of ['/home', '/about', '/contact', '/login', '/signup']) {
    await page.goto(path);
    await expect(page.getByRole('contentinfo')).toHaveText(
      '© Copyright 2058, Funglr Corporation',
    );
  }
});

test('06 logged-in routes loaded directly while logged out end at /login', async ({
  page,
}) => {
  for (const path of LOGGED_IN_ONLY_PATHS) {
    await page.goto(path);
    await expect(page, path).toHaveURL(urlEndsWith('/login'));
  }
});

test('06 / and unknown paths end at /home', async ({ page }) => {
  for (const path of UNKNOWN_PATHS) {
    await page.goto(path);
    await expect(page, path).toHaveURL(urlEndsWith('/home'));
  }
});

test('07 direct load and reload keep the URL on every route', async ({
  page,
}) => {
  for (const path of [...PUBLIC_PATHS, ...LOGGED_OUT_ONLY_PATHS]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page, path).toHaveURL(urlEndsWith(path));
    await page.reload();
    await expect(page, `${path} after reload`).toHaveURL(urlEndsWith(path));
  }
  for (const path of LOGGED_IN_ONLY_PATHS) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page, path).toHaveURL(urlEndsWith('/login'));
    await page.reload();
    await expect(page, `${path} after reload`).toHaveURL(urlEndsWith('/login'));
  }
  for (const path of UNKNOWN_PATHS) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page, path).toHaveURL(urlEndsWith('/home'));
    await page.reload();
    await expect(page, `${path} after reload`).toHaveURL(urlEndsWith('/home'));
  }
});

test('07 every route loads its MFE without the failure fallback', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  const failedMfeRequests: string[] = [];
  const mfeResponses: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('response', response => {
    const url = new URL(response.url());
    if (url.pathname.startsWith('/mfe/')) {
      mfeResponses.push(url.pathname);
      if (response.status() >= 400) {
        failedMfeRequests.push(`${response.status()} ${url.pathname}`);
      }
    }
  });

  for (const path of [...PUBLIC_PATHS, ...LOGGED_OUT_ONLY_PATHS]) {
    const before = mfeResponses.length;
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await expect(page, path).toHaveURL(urlEndsWith(path));
    // The page body comes from the welcome MFE: it was fetched, and the
    // shell's failure fallback is not on screen.
    expect(mfeResponses.length, `${path} fetched an MFE`).toBeGreaterThan(
      before,
    );
    await expect(page.getByText(FAILED_TEXT), path).toHaveCount(0);
    await expect(page.locator('main'), path).toHaveText(/\S/);
  }

  expect(failedMfeRequests).toEqual([]);
  expect(pageErrors).toEqual([]);
});
