import { URL } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { callShared } from './helpers/shared';
import { logIn, signUp } from './helpers/auth';

// Behaviours 1-4, 6, 7, 9, 12 and 13 of the shell (contracts/ui-names.md route table), against the composed build
// with the real remotes (E2E_BASE_URL, never a port chosen here; lane base FUNGLR_PORT_BASE=41000 in playwright.config.ts).
//
// Setup only, named here as the brief requires: page-context calls to `@funglr/shared` repository functions through
// `callShared` (createUser, createPost, setSession, clearSession). `setSession` is the login setup and
// `clearSession()` the logout setup for tests that do not act on login or logout. The actions under test (signup,
// login, Log Out, link and button clicks, direct loads, reloads) are real Playwright actions or navigations.
// A remote's own content is recognised by its `data-remote="<remote>/<Module>"` marker where it emits one; mfe_profiles
// Profile and People and mfe_posts PostPage do not, so they are recognised by what they render (a heading, the
// followers text, the PostCard marker of the post).
// Seeded users are named `<first> Shell`.

const FOOTER_TEXT = '© Copyright 2058, Funglr Corporation';
const LOGGED_OUT_NAV = ['Home', 'About', 'Contact', 'SignUp', 'Login'];
const LOGGED_IN_NAV = ['Profile page', 'User Dashboard', 'People'];

let counter = 0;

function uniqueEmail(first: string): string {
  counter += 1;
  return `${first.toLowerCase()}.${Date.now()}.${counter}@funglr.test`;
}

function remote(module: string): string {
  return `[data-remote="${module}"]`;
}

/** mfe_profiles/People: its level 1 heading. */
function peopleContent(page: Page): Locator {
  return page.getByRole('heading', { name: 'People', level: 1, exact: true });
}

/** mfe_profiles/Profile: the user's full name as heading, with its followers line. */
async function expectProfileContent(
  page: Page,
  fullName: string,
): Promise<void> {
  await expect(
    page.getByRole('heading', { name: fullName, level: 1, exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/^\d+ followers$/)).toBeVisible();
}

/** mfe_posts/PostPage renders the PostCard of the post. */
function postContent(page: Page, postId: string): Locator {
  return page.locator(
    `${remote('mfe_posts/PostCard')}[data-postid="${postId}"]`,
  );
}

/** Setup: loads react and react-dom through the federation share scope before the first callShared. */
async function prewarmShareScope(page: Page): Promise<void> {
  await page.evaluate(async () => {
    type Instance = { loadShare: (name: string) => Promise<unknown> };
    const federation = (
      globalThis as unknown as {
        __FEDERATION__?: { __INSTANCES__?: Instance[] };
      }
    ).__FEDERATION__;
    const instance = federation?.__INSTANCES__?.[0];
    if (!instance) {
      throw new Error('no federation instance on the page');
    }
    await instance.loadShare('react');
    await instance.loadShare('react-dom');
  });
}

/** Setup: opens /home (a logged-out route that always renders) so `@funglr/shared` is reachable. */
async function openShell(page: Page): Promise<void> {
  await page.goto('/home');
  await expect(page.locator(remote('mfe_entry/Home'))).toBeVisible();
  await prewarmShareScope(page);
}

/** Setup: creates a user through the repository and returns its id. */
async function createUser(page: Page, first: string): Promise<string> {
  const user = await callShared<{ id: string } | string>(page, 'createUser', {
    firstName: first,
    lastName: 'Shell',
    email: uniqueEmail(first),
    password: 'shell-pass-1',
  });
  if (typeof user === 'string') {
    throw new Error(`createUser refused the seed user: ${user}`);
  }
  return user.id;
}

/** Setup: a user who is signed in (session written through the repository). */
async function signedInUser(page: Page, first: string): Promise<string> {
  await openShell(page);
  const id = await createUser(page, first);
  await callShared(page, 'setSession', id);
  return id;
}

async function expectLoggedOutChrome(page: Page): Promise<void> {
  const nav = page.getByRole('navigation');
  for (const name of LOGGED_OUT_NAV) {
    await expect(nav.getByRole('link', { name, exact: true })).toBeVisible();
  }
  await expect(nav.getByRole('button', { name: 'Log Out' })).toHaveCount(0);
  await expect(page.getByText(FOOTER_TEXT)).toBeVisible();
}

async function expectLoggedInChrome(page: Page): Promise<void> {
  const nav = page.getByRole('navigation');
  for (const name of LOGGED_IN_NAV) {
    await expect(nav.getByRole('link', { name, exact: true })).toBeVisible();
  }
  await expect(nav.getByRole('button', { name: 'Log Out' })).toBeVisible();
  await expect(
    nav.getByRole('link', { name: 'Login', exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText(FOOTER_TEXT)).toHaveCount(0);
}

/**
 * Records the pathname of every main-frame navigation from now on and returns the live list (read it after the
 * action). Two real-browser sources feed it: Playwright's `framenavigated` (loads and history changes) and a page
 * script that wraps history.pushState and history.replaceState, so a client-side redirect through another path is
 * seen as well. The wrapper is installed in the current document and in every later one.
 */
async function trackPaths(page: Page): Promise<string[]> {
  const visited: string[] = [];
  page.on('framenavigated', frame => {
    if (frame === page.mainFrame()) {
      visited.push(new URL(frame.url()).pathname);
    }
  });
  await page.exposeFunction('funglrRecordPath', (pathname: string) => {
    visited.push(pathname);
  });
  const hookHistory = () => {
    const w = window as unknown as {
      funglrHistoryHooked?: boolean;
      funglrRecordPath: (pathname: string) => void;
    };
    if (w.funglrHistoryHooked) {
      return;
    }
    w.funglrHistoryHooked = true;
    const wrap = (original: History['pushState']): History['pushState'] =>
      function wrapped(this: History, data, unused, url) {
        original.call(this, data, unused, url);
        w.funglrRecordPath(window.location.pathname);
      };
    history.pushState = wrap(history.pushState);
    history.replaceState = wrap(history.replaceState);
  };
  await page.addInitScript(hookHistory);
  await page.evaluate(hookHistory);
  return visited;
}

async function expectVisible(locator: Locator): Promise<void> {
  await expect(locator).toBeVisible();
}

/** A URL whose pathname is exactly `path` (query and hash allowed). */
function urlEndingWith(path: string): RegExp {
  return new RegExp(
    `^https?://[^/]+${path.replace(
      /[.*+?^${}()|[\]\\/]/g,
      '\\$&',
    )}(\\?.*)?(#.*)?$`,
  );
}

async function storedSession(page: Page): Promise<string | null> {
  return page.evaluate(() => localStorage.getItem('funglr.session'));
}

test('1 logged-out nav and footer show the five links, the brand and the copyright line', async ({
  page,
}) => {
  await openShell(page);
  await expectLoggedOutChrome(page);
  const brand = page
    .getByRole('navigation')
    .getByRole('link', { name: 'Funglr', exact: true });
  await expect(brand).toBeVisible();
  await expect(brand).toHaveAttribute('href', '/home');
  await page.getByRole('link', { name: 'About', exact: true }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.locator(remote('mfe_entry/About'))).toBeVisible();
  await expectLoggedOutChrome(page);
});

test('2 logged-in nav shows Profile page, User Dashboard, People and Log Out, and no footer', async ({
  page,
}) => {
  const id = await signedInUser(page, 'Nina');
  await page.goto('/dashboard');
  await expect(page.locator(remote('mfe_feed/Dashboard'))).toBeVisible();
  await expectLoggedInChrome(page);
  await page.getByRole('link', { name: 'People', exact: true }).click();
  await expect(page).toHaveURL(/\/people$/);
  await expect(peopleContent(page)).toBeVisible();
  await page.getByRole('link', { name: 'Profile page', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/user/${id}$`));
  await expectProfileContent(page, 'Nina Shell');
  await expectLoggedInChrome(page);
});

test('3 guarded routes redirect: logged out to /login, logged in away from /login and /signup to /dashboard', async ({
  page,
}) => {
  await openShell(page);
  for (const path of [
    '/dashboard',
    '/people',
    '/compose/text',
    '/compose/image',
    '/compose/audio',
    '/user/nobody',
    '/post/nobody',
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator(remote('mfe_entry/Login'))).toBeVisible();
  }
  const id = await createUser(page, 'Gabe');
  await callShared(page, 'setSession', id);
  for (const path of ['/login', '/signup']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.locator(remote('mfe_feed/Dashboard'))).toBeVisible();
    await expectLoggedInChrome(page);
  }
});

test('4 / and an unknown path redirect to /home, logged out and logged in', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.locator(remote('mfe_entry/Home'))).toBeVisible();
  const unknown = ['/no-such-page', '/compose/video', '/user'];
  for (const path of unknown) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/home$/);
    await expect(page.locator(remote('mfe_entry/Home'))).toBeVisible();
  }
  const id = await createUser(page, 'Hana');
  await callShared(page, 'setSession', id);
  for (const path of ['/', ...unknown]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/home$/);
    await expect(page.locator(remote('mfe_entry/Home'))).toBeVisible();
    await expectLoggedInChrome(page);
  }
  await page.goto('/dashboard');
  await expect(page.locator(remote('mfe_feed/Dashboard'))).toBeVisible();
  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Funglr', exact: true })
    .click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.locator(remote('mfe_entry/Home'))).toBeVisible();
  await expectLoggedInChrome(page);
});

test('6 the session survives a reload and a fresh load of another route', async ({
  page,
}) => {
  const id = await signedInUser(page, 'Rhea');
  await page.goto('/dashboard');
  await expect(page.locator(remote('mfe_feed/Dashboard'))).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.locator(remote('mfe_feed/Dashboard'))).toBeVisible();
  await expectLoggedInChrome(page);
  await page.goto('/people');
  await expect(page).toHaveURL(/\/people$/);
  await expect(peopleContent(page)).toBeVisible();
  expect(await storedSession(page)).toContain(id);
});

type Access = 'all' | 'logged-out' | 'logged-in';
type Ids = { userId: string; postId: string };

type Content = (page: Page, ids: Ids) => Promise<void>;
const marked =
  (module: string): Content =>
  page =>
    expectVisible(page.locator(remote(module)));

// [title, access, what the route renders]; `<id>` in a title is the seeded user or post id.
const ROUTES: Array<[string, Access, Content]> = [
  ['/home', 'all', marked('mfe_entry/Home')],
  ['/about', 'all', marked('mfe_entry/About')],
  ['/contact', 'all', marked('mfe_entry/Contact')],
  ['/signup', 'logged-out', marked('mfe_entry/Signup')],
  ['/login', 'logged-out', marked('mfe_entry/Login')],
  ['/dashboard', 'logged-in', marked('mfe_feed/Dashboard')],
  ['/compose/text', 'logged-in', marked('mfe_compose/ComposeText')],
  ['/compose/image', 'logged-in', marked('mfe_compose/ComposeImage')],
  ['/compose/audio', 'logged-in', marked('mfe_compose/ComposeAudio')],
  ['/user/<id>', 'logged-in', page => expectProfileContent(page, 'Dora Shell')],
  ['/people', 'logged-in', page => expectVisible(peopleContent(page))],
  [
    '/post/<id>',
    'logged-in',
    (page, ids) => expectVisible(postContent(page, ids.postId)),
  ],
];

for (const [title, access, expectContent] of ROUTES) {
  test(`7 ${title} direct load and reload`, async ({ page }) => {
    await openShell(page);
    const userId = await createUser(page, 'Dora');
    const post = await callShared<{ id: string }>(page, 'createPost', {
      kind: 'text',
      authorId: userId,
      title: 'Shell route post',
      subject: 'Routes',
      body: 'A post for the direct load of /post/<id>.',
    });
    if (access === 'logged-in') {
      await callShared(page, 'setSession', userId);
    }
    const path = title.replace(
      '<id>',
      title.startsWith('/user') ? userId : post.id,
    );
    const ids = { userId, postId: post.id };
    await page.goto(path);
    await expect(page).toHaveURL(urlEndingWith(path));
    await expectContent(page, ids);
    await page.reload();
    await expect(page).toHaveURL(urlEndingWith(path));
    await expectContent(page, ids);
    if (access === 'logged-in') {
      await expectLoggedInChrome(page);
    }
  });
}

test('9 signup through the composed build ends on /user/<id>', async ({
  page,
}) => {
  await openShell(page);
  const visited = await trackPaths(page);
  await signUp(page, {
    firstName: 'Sadie',
    lastName: 'Signup',
    email: uniqueEmail('Sadie'),
    password: 'signup-pass-1',
  });
  await expect(page).toHaveURL(/\/user\/[^/]+$/);
  const id = new URL(page.url()).pathname.split('/').pop() ?? '';
  expect(id).not.toBe('');
  expect(visited).not.toContain('/dashboard');
  expect(await storedSession(page)).toContain(id);
  await expectProfileContent(page, 'Sadie Signup');
  await expectLoggedInChrome(page);
});

test('12 login through the composed build ends on /user/<id> without a detour through /dashboard', async ({
  page,
}) => {
  await openShell(page);
  const email = uniqueEmail('Lena');
  const created = await callShared<{ id: string } | string>(
    page,
    'createUser',
    { firstName: 'Lena', lastName: 'Login', email, password: 'login-pass-1' },
  );
  if (typeof created === 'string') {
    throw new Error(`createUser refused the seed user: ${created}`);
  }
  expect(await storedSession(page)).toBeNull();
  const visited = await trackPaths(page);
  await logIn(page, { email, password: 'login-pass-1' });
  await expect(page).toHaveURL(new RegExp(`/user/${created.id}$`));
  expect(visited).not.toContain('/dashboard');
  expect(await storedSession(page)).toContain(created.id);
  await expectProfileContent(page, 'Lena Login');
  await expectLoggedInChrome(page);
});

test('13 Log Out goes to /home and the session stays cleared after a reload', async ({
  page,
}) => {
  await signedInUser(page, 'Omar');
  await page.goto('/dashboard');
  await expect(page.locator(remote('mfe_feed/Dashboard'))).toBeVisible();
  await page.getByRole('button', { name: 'Log Out' }).click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.locator(remote('mfe_entry/Home'))).toBeVisible();
  await expectLoggedOutChrome(page);
  expect(await storedSession(page)).toBeNull();
  await page.reload();
  await expect(page).toHaveURL(/\/home$/);
  await expectLoggedOutChrome(page);
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login$/);
});
