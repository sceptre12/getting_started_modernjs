// Behaviours owned by the feed MFE: 33 and 35, plus the dashboard parts of
// 7, 15, 20, 22 and 28. Everything is created through the real UIs of the
// MFEs merged before feed (welcome, compose, people, posts, comments).
import { expect, test, type Page } from '@playwright/test';
import {
  card,
  logIn,
  logOut,
  newUser,
  openOwnProfile,
  signUp,
  type TestUser,
} from './support';

const EMPTY_TEXT = 'Your feed is empty. Follow people or write a post.';

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });

/** Titles of the post cards on the page, in page order. */
const cards = (page: Page) => page.getByRole('article').getByRole('heading');

async function openDashboard(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'User Dashboard' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

/** Write a text post from the dashboard's compose bar; ends on the dashboard. */
async function writeTextPost(page: Page, title: string): Promise<void> {
  await openDashboard(page);
  await button(page, 'Text').click();
  await expect(page).toHaveURL(/\/compose\/text$/);
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Subject').fill(`Subject of ${title}`);
  await page.getByLabel('Body').fill(`Body of ${title}`);
  await button(page, 'Submit').click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(card(page, title)).toBeVisible();
}

/** Open another user's profile by URL and press Follow or Unfollow. */
async function setFollow(
  page: Page,
  userId: string,
  action: 'Follow' | 'Unfollow',
): Promise<void> {
  await page.goto(`/user/${userId}`);
  await button(page, action).click();
  await expect(
    button(page, action === 'Follow' ? 'Unfollow' : 'Follow'),
  ).toBeVisible();
}

async function reblogOnProfile(
  page: Page,
  authorId: string,
  title: string,
): Promise<void> {
  await page.goto(`/user/${authorId}`);
  const target = card(page, title);
  await target.getByRole('button', { name: 'Reblog', exact: true }).click();
  await expect(
    target.getByRole('button', { name: 'Reblog', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
}

/** Sign up `user`, run `setup` while signed in, then log out. */
async function signUpThen(
  page: Page,
  user: TestUser,
  setup: (id: string) => Promise<void>,
): Promise<string> {
  const id = await signUp(page, user);
  await setup(id);
  await logOut(page);
  return id;
}

test('07 the dashboard feed shows after a direct load and a reload', async ({
  page,
}, testInfo) => {
  const me = newUser(testInfo, 1);
  await signUp(page, me);
  await writeTextPost(page, 'Reload me');
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(card(page, 'Reload me')).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(card(page, 'Reload me')).toBeVisible();
});

test('15 the dashboard shows Text, Image and Audio and each opens its compose route', async ({
  page,
}, testInfo) => {
  await signUp(page, newUser(testInfo, 1));
  await openDashboard(page);
  for (const [name, path] of [
    ['Text', '/compose/text'],
    ['Image', '/compose/image'],
    ['Audio', '/compose/audio'],
  ]) {
    await expect(button(page, name)).toBeVisible();
    await button(page, name).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await openDashboard(page);
  }
});

test('20 a submitted post shows first on the dashboard and Cancel saves nothing', async ({
  page,
}, testInfo) => {
  await signUp(page, newUser(testInfo, 1));
  await writeTextPost(page, 'Older post');
  await writeTextPost(page, 'Newest post');
  await expect(cards(page)).toHaveText(['Newest post', 'Older post']);

  // Cancel saves nothing: the dashboard and the own profile stay as they were.
  await button(page, 'Text').click();
  await expect(page).toHaveURL(/\/compose\/text$/);
  await page.getByLabel('Title').fill('Never saved');
  await page.getByLabel('Subject').fill('Never saved subject');
  await page.getByLabel('Body').fill('Never saved body');
  await button(page, 'Cancel').click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(cards(page)).toHaveText(['Newest post', 'Older post']);
  await expect(card(page, 'Never saved')).toHaveCount(0);
  await openOwnProfile(page);
  await expect(cards(page)).toHaveText(['Newest post', 'Older post']);
  await expect(card(page, 'Never saved')).toHaveCount(0);
});

test('22 a deleted post leaves the author and follower dashboards', async ({
  page,
}, testInfo) => {
  const author = newUser(testInfo, 1);
  const follower = newUser(testInfo, 2);
  const authorId = await signUpThen(page, author, async () => {
    await writeTextPost(page, 'Doomed post');
    await writeTextPost(page, 'Surviving post');
  });
  await signUp(page, follower);
  await setFollow(page, authorId, 'Follow');
  await openDashboard(page);
  await expect(cards(page)).toHaveText(['Surviving post', 'Doomed post']);
  await logOut(page);

  await logIn(page, author);
  await openDashboard(page);
  await card(page, 'Doomed post')
    .getByRole('button', { name: 'Delete post', exact: true })
    .click();
  await expect(card(page, 'Doomed post')).toHaveCount(0);
  await expect(cards(page)).toHaveText(['Surviving post']);
  await logOut(page);

  await logIn(page, follower);
  await openDashboard(page);
  await expect(card(page, 'Surviving post')).toBeVisible();
  await expect(card(page, 'Doomed post')).toHaveCount(0);
});

test('28 a reblog shows in a follower dashboard marked Reblogged by', async ({
  page,
}, testInfo) => {
  const author = newUser(testInfo, 1);
  const reblogger = newUser(testInfo, 2);
  const follower = newUser(testInfo, 3);
  const authorId = await signUpThen(page, author, async () => {
    await writeTextPost(page, 'Original post');
  });
  const rebloggerId = await signUpThen(page, reblogger, async () => {
    await reblogOnProfile(page, authorId, 'Original post');
  });
  await signUp(page, follower);
  // The follower follows the reblogger only: the original post is not in
  // the feed, its reblog is.
  await setFollow(page, rebloggerId, 'Follow');
  await openDashboard(page);
  const item = card(page, 'Original post');
  await expect(item).toHaveCount(1);
  await expect(item).toContainText(/Reblogged by .*First2/);
  await expect(item).toContainText(`Source ${author.firstName}`);
});

test('33 the feed shows own posts, own reblogs and followed users posts and reblogs, newest first', async ({
  page,
}, testInfo) => {
  const me = newUser(testInfo, 1);
  const friend = newUser(testInfo, 2);
  const stranger = newUser(testInfo, 3);

  const strangerId = await signUpThen(page, stranger, async () => {
    await writeTextPost(page, 'Stranger post');
    await writeTextPost(page, 'Stranger other post');
  });
  const friendId = await signUpThen(page, friend, async () => {
    await writeTextPost(page, 'Friend first');
    await reblogOnProfile(page, strangerId, 'Stranger post');
    await writeTextPost(page, 'Friend last');
  });

  await signUp(page, me);
  await writeTextPost(page, 'My post');
  await reblogOnProfile(page, strangerId, 'Stranger other post');
  await setFollow(page, friendId, 'Follow');
  await openDashboard(page);

  // Newest first, in the order things were made: my reblog, my post, then
  // the friend's last post, the friend's reblog and the friend's first post.
  await expect(cards(page)).toHaveText([
    'Stranger other post',
    'My post',
    'Friend last',
    'Stranger post',
    'Friend first',
  ]);
  await expect(card(page, 'Stranger other post')).toContainText(
    /Reblogged by .*First1/,
  );
  await expect(card(page, 'Stranger post')).toContainText(
    /Reblogged by .*First2/,
  );
  await expect(card(page, 'Friend last')).not.toContainText('Reblogged by');
  await expect(card(page, 'My post')).not.toContainText('Reblogged by');
  // The stranger's own posts are not in the feed, only the two reblogs of them.
  await expect(card(page, 'Stranger post')).toHaveCount(1);
  await expect(card(page, 'Stranger other post')).toHaveCount(1);
  await expect(page.getByText(EMPTY_TEXT)).toHaveCount(0);
});

test('33 unfollowing removes that user items from the feed', async ({
  page,
}, testInfo) => {
  const me = newUser(testInfo, 1);
  const friend = newUser(testInfo, 2);
  const stranger = newUser(testInfo, 3);
  const strangerId = await signUpThen(page, stranger, async () => {
    await writeTextPost(page, 'Stranger post');
  });
  const friendId = await signUpThen(page, friend, async () => {
    await writeTextPost(page, 'Friend post');
    await reblogOnProfile(page, strangerId, 'Stranger post');
  });
  await signUp(page, me);
  await writeTextPost(page, 'My post');
  await setFollow(page, friendId, 'Follow');
  await openDashboard(page);
  await expect(cards(page)).toHaveText([
    'My post',
    'Stranger post',
    'Friend post',
  ]);

  await setFollow(page, friendId, 'Unfollow');
  await openDashboard(page);
  await expect(cards(page)).toHaveText(['My post']);
  await page.reload();
  await expect(cards(page)).toHaveText(['My post']);
});

test('33 an empty feed shows a short message', async ({ page }, testInfo) => {
  await signUp(page, newUser(testInfo, 1));
  await openDashboard(page);
  await expect(page.getByText(EMPTY_TEXT)).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(0);
  await writeTextPost(page, 'First post');
  await expect(page.getByText(EMPTY_TEXT)).toHaveCount(0);
});

test('35 changes made through compose, posts, comments and people show on the dashboard at once and after a reload', async ({
  page,
  context,
}, testInfo) => {
  const me = newUser(testInfo, 1);
  const pal = newUser(testInfo, 2);
  const palId = await signUpThen(page, pal, async () => {
    await writeTextPost(page, 'Pal post');
  });
  await signUp(page, me);
  await openDashboard(page);
  await expect(page.getByText(EMPTY_TEXT)).toBeVisible();

  // `page` stays on the dashboard and is never reloaded until the end; a
  // second tab of the same browser context (same storage) makes the changes.
  const other = await context.newPage();
  await other.goto('/dashboard');
  await expect(other).toHaveURL(/\/dashboard$/);

  // people: follow
  await setFollow(other, palId, 'Follow');
  await expect(card(page, 'Pal post')).toBeVisible();
  await expect(page.getByText(EMPTY_TEXT)).toHaveCount(0);

  // compose: a new post shows first
  await writeTextPost(other, 'My post');
  await expect(cards(page)).toHaveText(['My post', 'Pal post']);

  // posts: like
  await other.goto(`/user/${palId}`);
  await card(other, 'Pal post')
    .getByRole('button', { name: 'Like', exact: true })
    .click();
  const palCard = card(page, 'Pal post');
  await expect(
    palCard.getByRole('button', { name: 'Like', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(palCard).toContainText(/(^|\D)1 notes/);

  // comments: reply
  const reply = card(other, 'Pal post').getByLabel('Write a reply...');
  await reply.fill('Nice one from the other tab');
  await card(other, 'Pal post')
    .getByRole('button', { name: 'Submit', exact: true })
    .click();
  await expect(palCard).toContainText('Nice one from the other tab');

  // all of it is still there after a reload
  await page.reload();
  await expect(cards(page)).toHaveText(['My post', 'Pal post']);
  await expect(
    card(page, 'Pal post').getByRole('button', { name: 'Like', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(card(page, 'Pal post')).toContainText(/(^|\D)1 notes/);
  await expect(card(page, 'Pal post')).toContainText(
    'Nice one from the other tab',
  );

  // people: unfollow removes the pal's post at once
  await setFollow(other, palId, 'Unfollow');
  await expect(card(page, 'Pal post')).toHaveCount(0);
  await expect(cards(page)).toHaveText(['My post']);

  // posts: delete my post, the feed is empty again
  await openDashboard(other);
  await card(other, 'My post')
    .getByRole('button', { name: 'Delete post', exact: true })
    .click();
  await expect(page.getByText(EMPTY_TEXT)).toBeVisible();
  await page.reload();
  await expect(page.getByText(EMPTY_TEXT)).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(0);
});
