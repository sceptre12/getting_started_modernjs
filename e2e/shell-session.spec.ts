// Shell behaviours seen while logged in: 3, 4, 6, 7. They need a real signup,
// so they live here (written with mfe-welcome). Only URLs, shell-owned
// content and the welcome pages are asserted; other MFEs' pages are not.
import { URL } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { newUser, signUp } from './support';

const FAILED_TEXT = 'This part of Funglr failed to load';
const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });

function urlEndsWith(path: string): RegExp {
  return new RegExp(`${path.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}$`);
}

test('03 logged-in nav shows Profile page, User Dashboard, People and Log Out, and hides SignUp and Login', async ({
  page,
}, testInfo) => {
  const id = await signUp(page, newUser(testInfo));
  await page.goto('/home');
  await expect(
    nav(page).getByRole('link', { name: 'Funglr', exact: true }),
  ).toHaveAttribute('href', '/home');
  const profile = nav(page).getByRole('link', {
    name: 'Profile page',
    exact: true,
  });
  await expect(profile).toHaveAttribute('href', `/user/${id}`);
  await expect(
    nav(page).getByRole('link', { name: 'User Dashboard', exact: true }),
  ).toHaveAttribute('href', '/dashboard');
  await expect(
    nav(page).getByRole('link', { name: 'People', exact: true }),
  ).toHaveAttribute('href', '/people');
  await expect(
    nav(page).getByRole('button', { name: 'Log Out' }),
  ).toBeVisible();
  for (const name of ['SignUp', 'Login']) {
    await expect(
      nav(page).getByRole('link', { name, exact: true }),
    ).toHaveCount(0);
  }

  await nav(page).getByRole('link', { name: 'User Dashboard' }).click();
  await expect(page).toHaveURL(urlEndsWith('/dashboard'));
  await nav(page).getByRole('link', { name: 'People' }).click();
  await expect(page).toHaveURL(urlEndsWith('/people'));
  await nav(page).getByRole('link', { name: 'Profile page' }).click();
  await expect(page).toHaveURL(urlEndsWith(`/user/${id}`));
});

test('04 logged in, there is no footer', async ({ page }, testInfo) => {
  await signUp(page, newUser(testInfo));
  for (const path of ['/home', '/about', '/contact', '/dashboard', '/people']) {
    await page.goto(path);
    await expect(
      nav(page).getByRole('button', { name: 'Log Out' }),
    ).toBeVisible();
    await expect(page.getByRole('contentinfo'), path).toHaveCount(0);
    await expect(page.getByText('© Copyright 2058'), path).toHaveCount(0);
  }
  await page.getByRole('button', { name: 'Log Out' }).click();
  await expect(page).toHaveURL(urlEndsWith('/home'));
  await expect(page.getByRole('contentinfo')).toHaveText(
    '© Copyright 2058, Funglr Corporation',
  );
});

test('06 a signed-in user who visits /login or /signup is sent to /dashboard', async ({
  page,
}, testInfo) => {
  await signUp(page, newUser(testInfo));
  for (const path of ['/login', '/signup']) {
    await page.goto(path);
    await expect(page, path).toHaveURL(urlEndsWith('/dashboard'));
    await page.reload();
    await expect(page, `${path} after reload`).toHaveURL(
      urlEndsWith('/dashboard'),
    );
  }
  // Arriving by a link inside the app (the back button) is also an arrival.
  await page.goto('/home');
  await page.goto('/login');
  await expect(page).toHaveURL(urlEndsWith('/dashboard'));
});

test('06 after Log Out the logged-in routes lead to /login again', async ({
  page,
}, testInfo) => {
  await signUp(page, newUser(testInfo));
  await page.getByRole('button', { name: 'Log Out' }).click();
  await expect(page).toHaveURL(urlEndsWith('/home'));
  for (const path of ['/dashboard', '/people', '/compose/text']) {
    await page.goto(path);
    await expect(page, path).toHaveURL(urlEndsWith('/login'));
  }
});

test('07 while logged in, every route keeps its URL on direct load and reload', async ({
  page,
}, testInfo) => {
  const id = await signUp(page, newUser(testInfo));
  const staying = [
    '/dashboard',
    '/compose/text',
    '/compose/image',
    '/compose/audio',
    `/user/${id}`,
    '/people',
    '/post/some-post-id',
  ];
  for (const path of staying) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page, path).toHaveURL(urlEndsWith(path));
    await page.reload();
    await expect(page, `${path} after reload`).toHaveURL(urlEndsWith(path));
    await expect(page.getByText(FAILED_TEXT), path).toHaveCount(0);
    await expect(
      nav(page).getByRole('button', { name: 'Log Out' }),
    ).toBeVisible();
  }
  for (const [path, end] of [
    ['/login', '/dashboard'],
    ['/signup', '/dashboard'],
    ['/', '/home'],
    ['/no/such/path', '/home'],
    ['/compose/xyz', '/home'],
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page, path).toHaveURL(urlEndsWith(end));
    await page.reload();
    await expect(page, `${path} after reload`).toHaveURL(urlEndsWith(end));
  }
});

test('07 while logged in, Home, About and Contact show their headings after a reload', async ({
  page,
}, testInfo) => {
  await signUp(page, newUser(testInfo));
  for (const [path, name] of [
    ['/home', 'Home'],
    ['/about', 'About'],
    ['/contact', 'Contact'],
  ]) {
    await page.goto(path);
    await page.reload();
    await expect(page, path).toHaveURL(urlEndsWith(path));
    await expect(
      page.getByRole('heading', { name, exact: true }),
      path,
    ).toBeVisible();
    await expect(page.getByText(FAILED_TEXT), path).toHaveCount(0);
  }
});

test('07 loading a logged-in route while logged in makes no failed MFE request or page error', async ({
  page,
}, testInfo) => {
  const pageErrors: string[] = [];
  const failed: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('response', response => {
    const url = new URL(response.url());
    if (url.pathname.startsWith('/mfe/') && response.status() >= 400) {
      failed.push(`${response.status()} ${url.pathname}`);
    }
  });
  await signUp(page, newUser(testInfo));
  await page.goto('/dashboard');
  await page.waitForLoadState('networkidle');
  expect(failed).toEqual([]);
  expect(pageErrors).toEqual([]);
});
