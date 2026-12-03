import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { callShared } from './helpers/shared';

// Behaviours 28, 33 and 35 against mfe_feed: the standalone host with stubs (E2E_BASE_URL = the feed serve) and,
// unchanged, the composed build (E2E_BASE_URL = the shell). Both expose /dashboard and /user/:userId.
//
// Setup only, named here as the brief requires: page-context calls to `@funglr/shared` repository functions through
// `callShared` (createUser, createPost, follow, toggleReblog, setSession). `follow` and `toggleReblog` build the
// fixture (who follows whom, who reblogged what); `setSession` is the login setup. Each test runs in a fresh browser
// context, so storage starts empty.
// Before the first callShared, `prewarmShareScope` awaits `instance.loadShare('react')` and `('react-dom')` on the
// first `__FEDERATION__.__INSTANCES__` entry in page context (setup), so callShared's synchronous get of
// `@funglr/shared` does not raise RUNTIME-006 in a standalone host.
// Every action under test (Follow, Unfollow, Like, reload) is a real Playwright click or navigation, never a
// repository call; a change made in a second page of the same context is clicked in that page.

type Person = { id: string; name: string };

const DASHBOARD = '[data-remote="mfe_feed/Dashboard"]';

let counter = 0;

async function newUser(page: Page, first: string): Promise<Person> {
  counter += 1;
  const email = `${first.toLowerCase()}.${Date.now()}.${counter}@funglr.test`;
  const user = await callShared<{ id: string } | 'EMAIL_IN_USE'>(
    page,
    'createUser',
    { firstName: first, lastName: 'Tester', email, password: 'secret-pass-1' },
  );
  if (user === 'EMAIL_IN_USE') {
    throw new Error('test user email is taken');
  }
  return { id: user.id, name: `${first} Tester` };
}

/** Setup: loads react and react-dom through the federation share scope before the first callShared. */
async function prewarmShareScope(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const federation = (
      globalThis as unknown as {
        __FEDERATION__?: { __INSTANCES__?: unknown[] };
      }
    ).__FEDERATION__;
    return (federation?.__INSTANCES__?.length ?? 0) > 0;
  });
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

/** Loads a federated page (the people route exists in both hosts) so callShared can reach `@funglr/shared`. */
async function openForSetup(page: Page): Promise<void> {
  await page.goto('/people');
  await prewarmShareScope(page);
}

async function loginAs(page: Page, person: Person): Promise<void> {
  await callShared(page, 'setSession', person.id);
}

/** Setup: creates a text post and waits a few ms so the next write gets a later timestamp. */
async function newPost(
  page: Page,
  author: Person,
  title: string,
): Promise<string> {
  const post = await callShared<{ id: string }>(page, 'createPost', {
    kind: 'text',
    authorId: author.id,
    title,
    subject: 'Feed',
    body: `${title} body`,
  });
  await page.waitForTimeout(20);
  return post.id;
}

/** Setup: records that `follower` follows `followee`, or that `user` reblogged the post. */
async function followSetup(
  page: Page,
  follower: Person,
  followee: Person,
): Promise<void> {
  await callShared(page, 'follow', follower.id, followee.id);
  await page.waitForTimeout(20);
}

async function reblogSetup(
  page: Page,
  postId: string,
  user: Person,
): Promise<void> {
  await callShared(page, 'toggleReblog', postId, user.id);
  await page.waitForTimeout(20);
}

async function showDashboard(page: Page): Promise<void> {
  await page.goto('/dashboard');
  await expect(page.locator(DASHBOARD)).toBeVisible();
}

function cards(page: Page): Locator {
  return page.getByRole('article');
}

function card(page: Page, title: string): Locator {
  return cards(page).filter({
    has: page.getByRole('heading', { name: title }),
  });
}

test("28 a follower's feed shows the reblog marked Reblogged by <name>", async ({
  page,
}) => {
  await openForSetup(page);
  const viewer = await newUser(page, 'Vera');
  const friend = await newUser(page, 'Finn');
  const stranger = await newUser(page, 'Sam');
  await followSetup(page, viewer, friend);
  await newPost(page, friend, 'Finn own post');
  const strangerPost = await newPost(page, stranger, 'Sam original post');
  await reblogSetup(page, strangerPost, friend);
  await loginAs(page, viewer);
  await showDashboard(page);
  const reblogged = card(page, 'Sam original post');
  await expect(reblogged).toHaveCount(1);
  await expect(reblogged).toContainText(`Reblogged by ${friend.name}`);
  await expect(card(page, 'Finn own post')).toHaveCount(1);
  await expect(card(page, 'Finn own post')).not.toContainText('Reblogged by');
  await expect(cards(page)).toHaveCount(2);
});

test('33 the feed has own posts, own reblogs and followed posts, newest first, and no one else', async ({
  page,
}) => {
  await openForSetup(page);
  const viewer = await newUser(page, 'Uma');
  const friend = await newUser(page, 'Bea');
  const stranger = await newUser(page, 'Cal');
  await followSetup(page, viewer, friend);
  await newPost(page, friend, 'Bea oldest post');
  const strangerPost = await newPost(page, stranger, 'Cal hidden post');
  await newPost(page, viewer, 'Uma own post');
  await reblogSetup(page, strangerPost, viewer);
  await newPost(page, stranger, 'Cal unrelated newer post');
  await loginAs(page, viewer);
  await showDashboard(page);
  await expect(cards(page)).toHaveCount(3);
  await expect(cards(page).getByRole('heading')).toContainText([
    'Cal hidden post',
    'Uma own post',
    'Bea oldest post',
  ]);
  await expect(card(page, 'Cal hidden post')).toContainText(
    `Reblogged by ${viewer.name}`,
  );
  await expect(card(page, 'Cal unrelated newer post')).toHaveCount(0);
});

test('33 a feed with nothing in it shows a short empty message and no post cards', async ({
  page,
}) => {
  await openForSetup(page);
  const viewer = await newUser(page, 'Nia');
  const friend = await newUser(page, 'Ola');
  await newPost(page, friend, 'Ola unseen post');
  await loginAs(page, viewer);
  await showDashboard(page);
  await expect(cards(page)).toHaveCount(0);
  await expect(
    page
      .locator(DASHBOARD)
      .getByText('Nothing here yet. Follow people or write a post.'),
  ).toBeVisible();
});

test('33 unfollowing a user removes that user items from the feed', async ({
  page,
}) => {
  await openForSetup(page);
  const viewer = await newUser(page, 'Pia');
  const friend = await newUser(page, 'Rex');
  const other = await newUser(page, 'Tia');
  await followSetup(page, viewer, friend);
  await followSetup(page, viewer, other);
  await newPost(page, friend, 'Rex post to lose');
  await newPost(page, other, 'Tia post to keep');
  await loginAs(page, viewer);
  await showDashboard(page);
  await expect(cards(page)).toHaveCount(2);
  await page.goto(`/user/${friend.id}`);
  await page.getByRole('button', { name: 'Unfollow', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Follow', exact: true }),
  ).toBeVisible();
  await showDashboard(page);
  await expect(card(page, 'Rex post to lose')).toHaveCount(0);
  await expect(card(page, 'Tia post to keep')).toHaveCount(1);
  await expect(cards(page)).toHaveCount(1);
});

test('35 a follow made in a second page shows on the open dashboard without reload and after reload', async ({
  page,
  context,
}) => {
  await openForSetup(page);
  const viewer = await newUser(page, 'Wes');
  const friend = await newUser(page, 'Xia');
  await newPost(page, friend, 'Xia live post');
  await loginAs(page, viewer);
  await showDashboard(page);
  await expect(cards(page)).toHaveCount(0);
  const second = await context.newPage();
  await second.goto(`/user/${friend.id}`);
  await second.getByRole('button', { name: 'Follow', exact: true }).click();
  await expect(
    second.getByRole('button', { name: 'Unfollow', exact: true }),
  ).toBeVisible();
  await expect(card(page, 'Xia live post')).toHaveCount(1);
  await page.reload();
  await expect(page.locator(DASHBOARD)).toBeVisible();
  await expect(card(page, 'Xia live post')).toHaveCount(1);
});

test('35 a Like made in a second page shows on the open dashboard without reload and after reload', async ({
  page,
  context,
}) => {
  await openForSetup(page);
  const viewer = await newUser(page, 'Yan');
  const friend = await newUser(page, 'Zed');
  await followSetup(page, viewer, friend);
  await newPost(page, friend, 'Zed likeable post');
  await loginAs(page, viewer);
  await showDashboard(page);
  const like = card(page, 'Zed likeable post').getByRole('button', {
    name: 'Like',
    exact: true,
  });
  await expect(like).toHaveAttribute('aria-pressed', 'false');
  const second = await context.newPage();
  await showDashboard(second);
  await card(second, 'Zed likeable post')
    .getByRole('button', { name: 'Like', exact: true })
    .click();
  await expect(
    card(second, 'Zed likeable post').getByRole('button', {
      name: 'Like',
      exact: true,
    }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(like).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator(DASHBOARD)).toBeVisible();
  await expect(like).toHaveAttribute('aria-pressed', 'true');
});
