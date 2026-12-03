import { createHash } from 'node:crypto';
import { URL } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { signUp } from './helpers/auth';
import type { Credentials } from './helpers/auth';

/*
 * Behaviours 5, 8, 9, 10, 11, 12 and 14 of the entry MFE (Home, About, Contact, Signup, Login).
 *
 * Page-context access, named here as the e2e rules require (architecture.md item 7 (f)):
 *  - Assertion only (never the action under test): readUsers() reads the `users` store of the IndexedDB
 *    database `funglr` (contracts/data-model.md) to check what was stored (tests 9, 10, 12 and 14), and
 *    readSession() reads the `funglr.session` key of localStorage (contracts/data-model.md:
 *    `{"userId": "<uuid>"}`) to check that signup and login started a session for the stored user (tests 9 and 12).
 *  - Setup only: signUp() of e2e/helpers/auth.ts types a first user through the UI, and endSession()
 *    removes the `funglr.session` key of localStorage so the next page load starts logged out
 *    (contracts/data-model.md: absent = logged out). No repository call is used for an action under test.
 * Every action under test is a real Playwright locator action (fill, click, goBack).
 * The base URL comes from E2E_BASE_URL through playwright.config.ts; no port is written here.
 * The same tests run on the standalone stub host and on the composed build with real remotes.
 */

type StoredUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
};

let counter = 0;

let seen: string[] = [];

test.beforeEach(({ page }) => {
  // Browser errors of this test: attached to it and printed on failure, so the run log shows them.
  seen = [];
  page.on('pageerror', error => {
    seen.push(`pageerror: ${error.message}`);
  });
  page.on('console', message => {
    if (message.type() === 'error') {
      seen.push(`console.error: ${message.text()}`);
    }
  });
});

test.afterEach(async ({ page }, testInfo) => {
  await testInfo.attach('browser-errors', {
    body: `url: ${page.url()}\n${seen.join('\n') || '(none)'}`,
    contentType: 'text/plain',
  });
  if (testInfo.status !== testInfo.expectedStatus) {
    console.log(
      `browser errors in "${testInfo.title}":\n${seen.join('\n') || '(none)'}`,
    );
  }
});

/** Navigates, then fails early with a clear message when the host rendered nothing into #root. */
async function open(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(
    page.locator('#root'),
    `#root is empty after loading ${path}: the host did not render. Browser errors: ${
      seen.join(' | ') || '(none)'
    }`,
  ).not.toBeEmpty();
}

function newUser(label: string): Credentials {
  counter += 1;
  return {
    firstName: 'Ada',
    lastName: `Tester${counter}`,
    email: `${label}-${Date.now()}-${counter}@example.test`,
    password: `pw-${label}-${counter}-secret`,
  };
}

async function readUsers(page: Page): Promise<StoredUser[]> {
  return page.evaluate(
    () =>
      new Promise<StoredUser[]>((resolve, reject) => {
        const open = indexedDB.open('funglr');
        open.onerror = () => reject(new Error('cannot open IndexedDB funglr'));
        open.onsuccess = () => {
          const db = open.result;
          const request = db
            .transaction('users', 'readonly')
            .objectStore('users')
            .getAll();
          request.onerror = () => reject(new Error('cannot read users'));
          request.onsuccess = () => {
            db.close();
            resolve(request.result as StoredUser[]);
          };
        };
      }),
  );
}

async function readSession(page: Page): Promise<unknown> {
  return page.evaluate(() => {
    const raw = localStorage.getItem('funglr.session');
    return raw === null ? null : (JSON.parse(raw) as unknown);
  });
}

async function endSession(page: Page): Promise<void> {
  await page.evaluate(() => localStorage.removeItem('funglr.session'));
}

async function fillSignup(page: Page, user: Credentials): Promise<void> {
  await page.getByLabel('First Name').fill(user.firstName);
  await page.getByLabel('Last Name').fill(user.lastName);
  await page.getByLabel('Email address').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
}

async function fillLogin(
  page: Page,
  email: string,
  password: string,
): Promise<void> {
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill(password);
}

test('5 home about and contact show their headings', async ({ page }) => {
  for (const name of ['Home', 'About', 'Contact']) {
    await open(page, `/${name.toLowerCase()}`);
    // The remote's own section, present on the standalone host and in the composed shell alike.
    const section = page.locator(`[data-remote="mfe_entry/${name}"]`);
    await expect(
      section.getByRole('heading', { level: 1, name, exact: true }),
    ).toBeVisible();
    await expect(section.locator('p').first()).not.toBeEmpty();
  }
});

test('8 signup submit is disabled until the form is valid', async ({
  page,
}) => {
  const user = newUser('valid');
  await open(page, '/signup');
  const submit = page.getByRole('button', { name: 'Submit' });
  await expect(submit).toBeDisabled();
  await page.getByLabel('First Name').fill(user.firstName);
  await page.getByLabel('Last Name').fill(user.lastName);
  await page.getByLabel('Email address').fill('not-an-email');
  await page.getByLabel('Password').fill(user.password);
  await expect(submit).toBeDisabled();
  await page.getByLabel('Email address').fill(user.email);
  await expect(submit).toBeEnabled();
  await page.getByLabel('Password').fill('');
  await expect(submit).toBeDisabled();
});

test('9 signup with a new email lands on /user/<id>', async ({ page }) => {
  const user = newUser('signup');
  await open(page, '/signup');
  await fillSignup(page, user);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/user\/[^/]+$/);
  const stored = (await readUsers(page)).filter(u => u.email === user.email);
  expect(stored).toHaveLength(1);
  expect(new URL(page.url()).pathname).toBe(`/user/${stored[0].id}`);
  expect(await readSession(page)).toEqual({ userId: stored[0].id });
});

test('9 after signup the Back button does not return to /signup', async ({
  page,
}) => {
  const user = newUser('back-signup');
  await open(page, '/home');
  await open(page, '/signup');
  await fillSignup(page, user);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/user\/[^/]+$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/home$/);
  expect(page.url()).not.toMatch(/\/signup/);
});

test('10 a duplicate email shows an error and creates nothing', async ({
  page,
}) => {
  const first = newUser('dup');
  await open(page, '/signup');
  await signUp(page, first);
  await endSession(page);
  await open(page, '/signup');
  await fillSignup(page, {
    ...first,
    firstName: 'Other',
    password: 'another-secret-1',
  });
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/signup$/);
  const stored = (await readUsers(page)).filter(u => u.email === first.email);
  expect(stored).toHaveLength(1);
  expect(stored[0].firstName).toBe(first.firstName);
});

test('11 login submit is disabled until valid', async ({ page }) => {
  await open(page, '/login');
  const submit = page.getByRole('button', { name: 'Submit' });
  await expect(submit).toBeDisabled();
  await page.getByLabel('Email address').fill('someone@example.test');
  await expect(submit).toBeDisabled();
  await page.getByLabel('Password').fill('some-password');
  await expect(submit).toBeEnabled();
  await page.getByLabel('Email address').fill('not-an-email');
  await expect(submit).toBeDisabled();
  await page.getByLabel('Email address').fill('someone@example.test');
  await expect(submit).toBeEnabled();
  await page.getByLabel('Email address').fill('');
  await expect(submit).toBeDisabled();
});

test('12 login with right credentials lands on /user/<id>', async ({
  page,
}) => {
  const user = newUser('login');
  await open(page, '/signup');
  await signUp(page, user);
  await endSession(page);
  await open(page, '/login');
  await fillLogin(page, user.email, user.password);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/user\/[^/]+$/);
  const stored = (await readUsers(page)).filter(u => u.email === user.email);
  expect(stored).toHaveLength(1);
  expect(new URL(page.url()).pathname).toBe(`/user/${stored[0].id}`);
  expect(await readSession(page)).toEqual({ userId: stored[0].id });
});

test('12 after login the Back button does not return to /login', async ({
  page,
}) => {
  const user = newUser('back-login');
  await open(page, '/signup');
  await signUp(page, user);
  await endSession(page);
  await open(page, '/home');
  await open(page, '/login');
  await fillLogin(page, user.email, user.password);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/user\/[^/]+$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/home$/);
  expect(page.url()).not.toMatch(/\/login/);
});

test('12 wrong credentials show LOGIN FAILED', async ({ page }) => {
  const user = newUser('wrong');
  await open(page, '/signup');
  await signUp(page, user);
  await endSession(page);
  await open(page, '/login');
  await fillLogin(page, user.email, 'not-the-password');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText('LOGIN FAILED')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test('14 the stored password is a SHA-256 hash, not plain text', async ({
  page,
}) => {
  const user = newUser('hash');
  await open(page, '/signup');
  await fillSignup(page, user);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/user\/[^/]+$/);
  const stored = (await readUsers(page)).filter(u => u.email === user.email);
  expect(stored).toHaveLength(1);
  const expected = createHash('sha256')
    .update(user.password, 'utf8')
    .digest('hex');
  expect(stored[0].passwordHash).toBe(expected);
  expect(stored[0].passwordHash).toMatch(/^[0-9a-f]{64}$/);
  expect(stored[0].passwordHash).not.toBe(user.password);
  expect(JSON.stringify(stored[0])).not.toContain(user.password);
});
