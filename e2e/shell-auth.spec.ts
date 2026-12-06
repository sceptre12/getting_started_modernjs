import { createHash } from 'crypto';

import { expect, test, Page } from '@playwright/test';

import { logIn, logOut, signUp, uniqueUser, TestUser } from './support';

// Brief items 1-14 (shell, nav, guard, auth) against the served production
// build at FUNGLR_BASE_URL (playwright.config.ts, ports.md PT-4). Selectors are
// role and accessible name (a11y-names.md); only real clicks and typing.

const FOOTER_TEXT = '© Copyright 2058, Funglr Corporation';
const DUPLICATE_EMAIL_TEXT = 'That email is already in use';
const LOGIN_FAILED_TEXT = 'LOGIN FAILED';
const EMPTY_FEED_TEXT = 'Nothing here yet. Follow someone or write a post.';

// The logged-in only paths of routes.md; a logged-out visit goes to /login.
const LOGGED_IN_PATHS = [
  '/dashboard',
  '/compose/text',
  '/compose/image',
  '/compose/audio',
  '/people',
  '/user/some-user-id',
  '/post/some-post-id',
];

interface StoredUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  createdAt: number;
}

function primaryNav(page: Page) {
  return page.getByRole('navigation');
}

function fullName(user: TestUser): string {
  return `${user.firstName} ${user.lastName}`;
}

function sha256Hex(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

// The id of the signed-in user, read from the /user/<id> URL signUp lands on.
function ownId(page: Page): string {
  const match = /\/user\/([^/]+)$/.exec(page.url());
  if (match === null) {
    throw new Error(`not on a profile URL: ${page.url()}`);
  }
  return match[1];
}

// Read-only read of the stored users through the page's own IndexedDB
// (storage.md ST-1, ST-2: database `funglr`, store `users`).
async function readStoredUsers(page: Page): Promise<StoredUser[]> {
  return page.evaluate(
    () =>
      new Promise<StoredUser[]>((resolve, reject) => {
        const open = indexedDB.open('funglr');
        open.onerror = () => reject(new Error('cannot open database funglr'));
        open.onsuccess = () => {
          const db = open.result;
          const request = db
            .transaction('users', 'readonly')
            .objectStore('users')
            .getAll();
          request.onerror = () => {
            db.close();
            reject(new Error('cannot read store users'));
          };
          request.onsuccess = () => {
            db.close();
            resolve(request.result as StoredUser[]);
          };
        };
      }),
  );
}

async function expectHeading(page: Page, name: string): Promise<void> {
  await expect(
    page.getByRole('heading', { level: 1, name, exact: true }),
  ).toBeVisible();
}

async function fillSignup(page: Page, user: TestUser): Promise<void> {
  const form = page.locator('form');
  await form.getByLabel('First Name').fill(user.firstName);
  await form.getByLabel('Last Name').fill(user.lastName);
  await form.getByLabel('Email address').fill(user.email);
  await form.getByLabel('Password').fill(user.password);
}

test.describe('shell and auth', () => {
  test('1 brand Funglr links to /home', async ({ page }) => {
    await page.goto('/about');
    await expect(page).toHaveURL(/\/about$/);
    const brand = primaryNav(page).getByRole('link', {
      name: 'Funglr',
      exact: true,
    });
    await expect(brand).toHaveAttribute('href', '/home');
    await brand.click();
    await expect(page).toHaveURL(/\/home$/);
    await expectHeading(page, 'Home');

    // The brand is still there, and still goes home, once logged in.
    const user = uniqueUser('brand');
    await signUp(page, user);
    await page.goto('/about');
    await expect(page).toHaveURL(/\/about$/);
    await primaryNav(page)
      .getByRole('link', { name: 'Funglr', exact: true })
      .click();
    await expect(page).toHaveURL(/\/home$/);
    await expectHeading(page, 'Home');
  });

  test('2 logged-out nav shows Home, About, Contact, SignUp, Login', async ({
    page,
  }) => {
    await page.goto('/home');
    const nav = primaryNav(page);
    for (const name of ['Home', 'About', 'Contact', 'SignUp', 'Login']) {
      await expect(nav.getByRole('link', { name, exact: true })).toBeVisible();
    }
    for (const name of ['Profile page', 'User Dashboard', 'People']) {
      await expect(nav.getByRole('link', { name, exact: true })).toHaveCount(0);
    }
    await expect(nav.getByRole('button', { name: 'Log Out' })).toHaveCount(0);

    await nav.getByRole('link', { name: 'About', exact: true }).click();
    await expect(page).toHaveURL(/\/about$/);
    await nav.getByRole('link', { name: 'Contact', exact: true }).click();
    await expect(page).toHaveURL(/\/contact$/);
    await nav.getByRole('link', { name: 'SignUp', exact: true }).click();
    await expect(page).toHaveURL(/\/signup$/);
    await nav.getByRole('link', { name: 'Login', exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
    await nav.getByRole('link', { name: 'Home', exact: true }).click();
    await expect(page).toHaveURL(/\/home$/);
  });

  test('3 logged-in nav shows Profile page, User Dashboard, People, Log Out and hides SignUp, Login', async ({
    page,
  }) => {
    const user = uniqueUser('nav');
    await signUp(page, user);
    const id = ownId(page);
    const nav = primaryNav(page);

    await expect(
      nav.getByRole('link', { name: 'Profile page', exact: true }),
    ).toHaveAttribute('href', `/user/${id}`);
    await expect(
      nav.getByRole('link', { name: 'User Dashboard', exact: true }),
    ).toHaveAttribute('href', '/dashboard');
    await expect(
      nav.getByRole('link', { name: 'People', exact: true }),
    ).toHaveAttribute('href', '/people');
    await expect(nav.getByRole('button', { name: 'Log Out' })).toBeVisible();
    await expect(
      nav.getByRole('link', { name: 'SignUp', exact: true }),
    ).toHaveCount(0);
    await expect(
      nav.getByRole('link', { name: 'Login', exact: true }),
    ).toHaveCount(0);

    await nav.getByRole('link', { name: 'User Dashboard' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await nav.getByRole('link', { name: 'People' }).click();
    await expect(page).toHaveURL(/\/people$/);
    await nav.getByRole('link', { name: 'Profile page' }).click();
    await expect(page).toHaveURL(new RegExp(`/user/${id}$`));
    await expectHeading(page, fullName(user));
  });

  test('4 footer shows only when logged out', async ({ page }) => {
    const footer = page.getByText(FOOTER_TEXT, { exact: true });
    await page.goto('/home');
    await expect(footer).toBeVisible();
    await page.goto('/about');
    await expect(footer).toBeVisible();

    await signUp(page, uniqueUser('footer'));
    await expect(footer).toHaveCount(0);
    await primaryNav(page)
      .getByRole('link', { name: 'User Dashboard' })
      .click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(footer).toHaveCount(0);

    await logOut(page);
    await expect(footer).toBeVisible();
  });

  test('5 Home, About and Contact show their heading and text', async ({
    page,
  }) => {
    await page.goto('/home');
    await expectHeading(page, 'Home');
    await expect(
      page
        .getByRole('main')
        .getByText('Welcome to Funglr, where mushrooms and people connect.'),
    ).toBeVisible();

    await primaryNav(page)
      .getByRole('link', { name: 'About', exact: true })
      .click();
    await expect(page).toHaveURL(/\/about$/);
    await expectHeading(page, 'About');
    await expect(
      page
        .getByRole('main')
        .getByText('Funglr is a small social network for sharing posts.'),
    ).toBeVisible();

    await primaryNav(page)
      .getByRole('link', { name: 'Contact', exact: true })
      .click();
    await expect(page).toHaveURL(/\/contact$/);
    await expectHeading(page, 'Contact');
    await expect(
      page.getByRole('main').getByText('Write to us at hello@funglr.example.'),
    ).toBeVisible();
  });

  test('6 guard sends logged-out visitors to /login and logged-in visitors away from /login and /signup', async ({
    page,
  }) => {
    for (const path of LOGGED_IN_PATHS) {
      await page.goto(path);
      await expect(page, `logged out on ${path}`).toHaveURL(/\/login$/);
      await expectHeading(page, 'Log in');
    }

    await signUp(page, uniqueUser('guard'));
    await page.goto('/login');
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto('/signup');
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto('/no-such-page');
    await expect(page).toHaveURL(/\/home$/);
    await expectHeading(page, 'Home');
  });

  test('7 deep link and refresh work on every route', async ({ page }) => {
    test.setTimeout(120000);

    interface Visit {
      path: string;
      url: RegExp;
      check: () => Promise<void>;
    }

    async function visit({ path, url, check }: Visit): Promise<void> {
      const loaded = await page.goto(path);
      expect(loaded?.status(), `status of ${path}`).toBe(200);
      await expect(page, `url after loading ${path}`).toHaveURL(url);
      await check();
      const refreshed = await page.reload();
      expect(refreshed?.status(), `status of refresh on ${path}`).toBe(200);
      await expect(page, `url after refresh on ${path}`).toHaveURL(url);
      await check();
    }

    const loggedOut: Visit[] = [
      {
        path: '/',
        url: /\/home$/,
        check: () => expectHeading(page, 'Home'),
      },
      {
        path: '/home',
        url: /\/home$/,
        check: () => expectHeading(page, 'Home'),
      },
      {
        path: '/about',
        url: /\/about$/,
        check: () => expectHeading(page, 'About'),
      },
      {
        path: '/contact',
        url: /\/contact$/,
        check: () => expectHeading(page, 'Contact'),
      },
      {
        path: '/signup',
        url: /\/signup$/,
        check: () => expectHeading(page, 'Sign up'),
      },
      {
        path: '/login',
        url: /\/login$/,
        check: () => expectHeading(page, 'Log in'),
      },
      {
        path: '/dashboard',
        url: /\/login$/,
        check: () => expectHeading(page, 'Log in'),
      },
      {
        path: '/no-such-page',
        url: /\/home$/,
        check: () => expectHeading(page, 'Home'),
      },
    ];
    for (const entry of loggedOut) {
      await visit(entry);
    }

    const user = uniqueUser('deeplink');
    await signUp(page, user);
    const id = ownId(page);
    const loggedIn: Visit[] = [
      {
        path: '/dashboard',
        url: /\/dashboard$/,
        check: () => expect(page.getByText(EMPTY_FEED_TEXT)).toBeVisible(),
      },
      {
        path: '/compose/text',
        url: /\/compose\/text$/,
        check: () =>
          expect(
            page.getByRole('form', { name: 'New text post' }),
          ).toBeVisible(),
      },
      {
        path: '/compose/image',
        url: /\/compose\/image$/,
        check: () =>
          expect(
            page.getByRole('form', { name: 'New image post' }),
          ).toBeVisible(),
      },
      {
        path: '/compose/audio',
        url: /\/compose\/audio$/,
        check: () =>
          expect(
            page.getByRole('form', { name: 'New audio post' }),
          ).toBeVisible(),
      },
      {
        path: `/user/${id}`,
        url: new RegExp(`/user/${id}$`),
        check: () => expectHeading(page, fullName(user)),
      },
      {
        path: '/people',
        url: /\/people$/,
        check: () => expectHeading(page, 'People'),
      },
      {
        path: '/post/no-such-post',
        url: /\/post\/no-such-post$/,
        check: () =>
          expect(
            page.getByRole('alert').filter({ hasText: 'Post not found' }),
          ).toBeVisible(),
      },
      {
        path: '/login',
        url: /\/dashboard$/,
        check: () =>
          expect(
            primaryNav(page).getByRole('button', { name: 'Log Out' }),
          ).toBeVisible(),
      },
      {
        path: '/signup',
        url: /\/dashboard$/,
        check: () =>
          expect(
            primaryNav(page).getByRole('button', { name: 'Log Out' }),
          ).toBeVisible(),
      },
      {
        path: '/',
        url: /\/home$/,
        check: () => expectHeading(page, 'Home'),
      },
    ];
    for (const entry of loggedIn) {
      await visit(entry);
    }
  });

  test('8 signup form keeps Submit disabled until every field is valid', async ({
    page,
  }) => {
    const user = uniqueUser('form');
    await page.goto('/signup');
    const form = page.locator('form');
    const submit = form.getByRole('button', { name: 'Submit' });
    await expect(form.getByLabel('First Name')).toBeVisible();
    await expect(form.getByLabel('Last Name')).toBeVisible();
    await expect(form.getByLabel('Email address')).toBeVisible();
    await expect(form.getByLabel('Password')).toBeVisible();
    await expect(submit).toBeDisabled();

    await form.getByLabel('First Name').fill(user.firstName);
    await expect(submit).toBeDisabled();
    await form.getByLabel('Last Name').fill(user.lastName);
    await expect(submit).toBeDisabled();
    await form.getByLabel('Email address').fill('not-an-email');
    await form.getByLabel('Password').fill(user.password);
    await expect(submit).toBeDisabled();
    await form.getByLabel('Email address').fill(user.email);
    await expect(submit).toBeEnabled();

    await form.getByLabel('Password').fill('   ');
    await expect(submit).toBeDisabled();
    await form.getByLabel('Password').fill(user.password);
    await expect(submit).toBeEnabled();
    await form.getByLabel('First Name').fill('   ');
    await expect(submit).toBeDisabled();
  });

  test('9 a new signup logs in and lands on the own profile', async ({
    page,
  }) => {
    const user = uniqueUser('signup');
    await page.goto('/signup');
    await fillSignup(page, user);
    await page.locator('form').getByRole('button', { name: 'Submit' }).click();

    await expect(page).toHaveURL(/\/user\/[^/]+$/);
    await expectHeading(page, fullName(user));
    const nav = primaryNav(page);
    await expect(nav.getByRole('button', { name: 'Log Out' })).toBeVisible();
    await expect(
      nav.getByRole('link', { name: 'Profile page', exact: true }),
    ).toHaveAttribute('href', `/user/${ownId(page)}`);
  });

  test('10 a duplicate email shows an error and creates nothing', async ({
    page,
  }) => {
    const first = uniqueUser('dup');
    await signUp(page, first);
    await logOut(page);

    await page.goto('/signup');
    const second: TestUser = {
      firstName: 'Second',
      lastName: 'Person',
      email: first.email.toUpperCase(),
      password: 'Different1!x',
    };
    await fillSignup(page, second);
    await page.locator('form').getByRole('button', { name: 'Submit' }).click();

    await expect(
      page.getByRole('alert').filter({ hasText: DUPLICATE_EMAIL_TEXT }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/signup$/);
    await expect(
      primaryNav(page).getByRole('button', { name: 'Log Out' }),
    ).toHaveCount(0);
    const stored = await readStoredUsers(page);
    const sameEmail = stored.filter(
      record => record.email === first.email.toLowerCase(),
    );
    expect(sameEmail, 'users with the duplicated email').toHaveLength(1);
    expect(sameEmail[0].firstName).toBe(first.firstName);
    expect(stored.some(record => record.firstName === 'Second')).toBe(false);

    // The original account is untouched: it still logs in with its own password.
    await logIn(page, first);
    await expect(page).toHaveURL(/\/user\/[^/]+$/);
    await expectHeading(page, fullName(first));
  });

  test('11 login form keeps Submit disabled until email and password are valid', async ({
    page,
  }) => {
    await page.goto('/login');
    const form = page.locator('form');
    const submit = form.getByRole('button', { name: 'Submit' });
    await expect(form.getByLabel('Email address')).toBeVisible();
    await expect(form.getByLabel('Password')).toBeVisible();
    await expect(submit).toBeDisabled();

    await form.getByLabel('Email address').fill('someone@example.test');
    await expect(submit).toBeDisabled();
    await form.getByLabel('Password').fill('Passw0rd!x');
    await expect(submit).toBeEnabled();
    await form.getByLabel('Email address').fill('not-an-email');
    await expect(submit).toBeDisabled();
    await form.getByLabel('Email address').fill('someone@example.test');
    await form.getByLabel('Password').fill('');
    await expect(submit).toBeDisabled();
  });

  test('12 a wrong login shows LOGIN FAILED and the right login lands on the own profile', async ({
    page,
  }) => {
    const user = uniqueUser('login');
    await signUp(page, user);
    await logOut(page);

    await logIn(page, { email: user.email, password: 'wrong-Passw0rd' });
    const failed = page
      .getByRole('alert')
      .filter({ hasText: LOGIN_FAILED_TEXT });
    await expect(failed).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      primaryNav(page).getByRole('button', { name: 'Log Out' }),
    ).toHaveCount(0);

    const form = page.locator('form');
    await form.getByLabel('Email address').fill('nobody-here@example.test');
    await form.getByLabel('Password').fill(user.password);
    await form.getByRole('button', { name: 'Submit' }).click();
    await expect(failed).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);

    await form.getByLabel('Email address').fill(user.email);
    await form.getByLabel('Password').fill(user.password);
    await form.getByRole('button', { name: 'Submit' }).click();
    await expect(page).toHaveURL(/\/user\/[^/]+$/);
    await expectHeading(page, fullName(user));
  });

  test('13 the session survives a reload and Log Out goes to /home', async ({
    page,
  }) => {
    const user = uniqueUser('session');
    await signUp(page, user);
    const id = ownId(page);
    const nav = primaryNav(page);

    await page.reload();
    await expect(page).toHaveURL(new RegExp(`/user/${id}$`));
    await expectHeading(page, fullName(user));
    await expect(nav.getByRole('button', { name: 'Log Out' })).toBeVisible();

    await nav.getByRole('link', { name: 'User Dashboard' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.reload();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(nav.getByRole('button', { name: 'Log Out' })).toBeVisible();

    await nav.getByRole('button', { name: 'Log Out' }).click();
    await expect(page).toHaveURL(/\/home$/);
    await expect(
      nav.getByRole('link', { name: 'Login', exact: true }),
    ).toBeVisible();
    await expect(nav.getByRole('button', { name: 'Log Out' })).toHaveCount(0);
    await expect(page.getByText(FOOTER_TEXT, { exact: true })).toBeVisible();

    await page.reload();
    await expect(page).toHaveURL(/\/home$/);
    await expect(
      nav.getByRole('link', { name: 'Login', exact: true }),
    ).toBeVisible();
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('14 the password is never stored in plain text', async ({ page }) => {
    const user = uniqueUser('hash');
    await signUp(page, user);

    const stored = await readStoredUsers(page);
    const matching = stored.filter(
      candidate => candidate.email === user.email.toLowerCase(),
    );
    expect(matching, 'stored users with this email').toHaveLength(1);
    const record = matching[0];
    expect(record.passwordHash).toMatch(/^[0-9a-f]{64}$/);
    expect(record.passwordHash).toBe(sha256Hex(user.password));
    expect(record.passwordHash).not.toBe(user.password);
    expect(JSON.stringify(record)).not.toContain(user.password);
  });
});
