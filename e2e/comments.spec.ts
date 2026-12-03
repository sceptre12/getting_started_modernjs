// Behaviours 23-26 (comments), plus the comment parts of 22 and 34.
// Data is created through the real screens of the MFEs merged before
// comments: welcome (signup, login), compose (text post form), people
// (profile page that lists cards) and posts (cards, post page).
import { URL } from 'node:url';
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  card,
  logIn,
  logOut,
  newUser,
  openOwnProfile,
  signUp,
  type TestUser,
} from './support';

const REPLY = 'Write a reply...';

/** Create a text post through /compose/text; ends on /dashboard (20). */
async function createTextPost(page: Page, title: string): Promise<void> {
  await page.goto('/compose/text');
  await page.getByLabel('Title', { exact: true }).fill(title);
  await page.getByLabel('Subject', { exact: true }).fill(`Subject of ${title}`);
  await page.getByLabel('Body', { exact: true }).fill(`Body of ${title}`);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

/** Sign up a user and create one post; ends on their own profile with the card visible. */
async function authorWithPost(
  page: Page,
  user: TestUser,
  title: string,
): Promise<{ userId: string }> {
  const userId = await signUp(page, user);
  await createTextPost(page, title);
  await openOwnProfile(page);
  await expect(card(page, title)).toBeVisible();
  return { userId };
}

async function reply(thread: Locator, text: string): Promise<void> {
  await thread.getByLabel(REPLY).fill(text);
  await thread.getByRole('button', { name: 'Submit' }).click();
  // The box clears once the comment is saved; wait so the next reply is not wiped.
  await expect(thread.getByLabel(REPLY)).toHaveValue('');
}

/** Open another user's profile by URL (the session is in localStorage). */
async function visitProfile(page: Page, userId: string): Promise<void> {
  await page.goto(`/user/${userId}`);
}

/** Click the card heading to reach /post/:id; returns the post path. */
async function openPostPage(page: Page, title: string): Promise<string> {
  await card(page, title)
    .getByRole('heading', { name: title, exact: true })
    .getByRole('link')
    .click();
  await expect(page).toHaveURL(/\/post\/[^/]+$/);
  return new URL(page.url()).pathname;
}

test('23 each card has a reply box and Submit; an empty reply cannot be sent', async ({
  page,
}, testInfo) => {
  const title = `Reply box ${testInfo.testId}`;
  await authorWithPost(page, newUser(testInfo), title);
  const thread = card(page, title);
  await expect(thread.getByLabel(REPLY)).toBeVisible();
  const submit = thread.getByRole('button', { name: 'Submit' });
  await expect(submit).toBeVisible();
  await expect(submit).toBeDisabled();
  await thread.getByLabel(REPLY).fill('   ');
  await expect(submit).toBeDisabled();
  await expect(
    thread.getByRole('button', { name: 'Delete comment' }),
  ).toHaveCount(0);
  await thread.getByLabel(REPLY).fill('first words');
  await expect(submit).toBeEnabled();
  await thread.getByLabel(REPLY).fill('');
  await expect(submit).toBeDisabled();
  await expect(thread.getByText('first words')).toHaveCount(0);
});

test('24 a new comment appears on the card with the commenter name, at once and after reload', async ({
  page,
}, testInfo) => {
  const author = newUser(testInfo, 1);
  const title = `New comment ${testInfo.testId}`;
  await authorWithPost(page, author, title);
  const thread = card(page, title);
  await reply(thread, 'my first reply');
  await expect(thread.getByText('my first reply')).toBeVisible();
  await expect(
    thread
      .getByRole('region', { name: 'Comments' })
      .getByText(`${author.firstName} ${author.lastName}`),
  ).toBeVisible();
  await expect(thread.getByLabel(REPLY)).toHaveValue('');
  await page.reload();
  await expect(card(page, title).getByText('my first reply')).toBeVisible();
});

test('24 a comment by another user shows their name', async ({
  page,
}, testInfo) => {
  const author = newUser(testInfo, 1);
  const visitor = newUser(testInfo, 2);
  const title = `Other name ${testInfo.testId}`;
  await signUp(page, author);
  await createTextPost(page, title);
  const authorId = await openOwnProfile(page);
  await logOut(page);
  await signUp(page, visitor);
  await visitProfile(page, authorId);
  const thread = card(page, title);
  await reply(thread, 'hello from the visitor');
  await expect(thread.getByText('hello from the visitor')).toBeVisible();
  await expect(
    thread
      .getByRole('region', { name: 'Comments' })
      .getByText(`${visitor.firstName} ${visitor.lastName}`),
  ).toBeVisible();
});

test('25 the card shows the oldest comment; the rest sit behind More comments, closed by default, oldest first', async ({
  page,
}, testInfo) => {
  const title = `Thread ${testInfo.testId}`;
  await authorWithPost(page, newUser(testInfo), title);
  const thread = card(page, title);
  await expect(
    thread.getByRole('button', { name: 'More comments' }),
  ).toHaveCount(0);
  await reply(thread, 'comment one');
  await expect(thread.getByText('comment one')).toBeVisible();
  await expect(
    thread.getByRole('button', { name: 'More comments' }),
  ).toHaveCount(0);
  await reply(thread, 'comment two');
  await reply(thread, 'comment three');
  const more = thread.getByRole('button', { name: 'More comments' });
  await expect(more).toBeVisible();
  await expect(more).toHaveAttribute('aria-expanded', 'false');
  await expect(thread.getByText('comment one')).toBeVisible();
  await expect(thread.getByText('comment two')).toHaveCount(0);
  await expect(thread.getByText('comment three')).toHaveCount(0);
  await page.reload();
  await expect(card(page, title).getByText('comment one')).toBeVisible();
  await expect(card(page, title).getByText('comment two')).toHaveCount(0);
  await card(page, title)
    .getByRole('button', { name: 'More comments' })
    .click();
  const items = card(page, title).getByRole('listitem');
  await expect(items).toHaveCount(3);
  await expect(items.nth(0)).toContainText('comment one');
  await expect(items.nth(1)).toContainText('comment two');
  await expect(items.nth(2)).toContainText('comment three');
});

test('26 Delete comment shows for the comment author and the post author only, and removes that comment only', async ({
  page,
}, testInfo) => {
  const author = newUser(testInfo, 1);
  const commenter = newUser(testInfo, 2);
  const stranger = newUser(testInfo, 3);
  const title = `Delete rights ${testInfo.testId}`;
  await signUp(page, author);
  await createTextPost(page, title);
  const authorId = await openOwnProfile(page);
  await logOut(page);

  await signUp(page, commenter);
  await visitProfile(page, authorId);
  await reply(card(page, title), 'by the commenter');
  await logOut(page);

  await logIn(page, author);
  await visitProfile(page, authorId);
  await reply(card(page, title), 'by the post author');
  await openPostPage(page, title);
  const postPage = page.getByRole('article');
  const rowOf = (text: string) =>
    postPage.getByRole('listitem').filter({ hasText: text });
  await expect(rowOf('by the commenter')).toBeVisible();
  await expect(rowOf('by the post author')).toBeVisible();
  // The post author may delete both comments.
  await expect(
    rowOf('by the commenter').getByRole('button', { name: 'Delete comment' }),
  ).toBeVisible();
  await expect(
    rowOf('by the post author').getByRole('button', { name: 'Delete comment' }),
  ).toBeVisible();
  const postPath = new URL(page.url()).pathname;
  await logOut(page);

  // The comment author sees Delete comment on their own comment only.
  await logIn(page, commenter);
  await page.goto(postPath);
  await expect(rowOf('by the post author')).toBeVisible();
  await expect(
    rowOf('by the commenter').getByRole('button', { name: 'Delete comment' }),
  ).toBeVisible();
  await expect(
    rowOf('by the post author').getByRole('button', { name: 'Delete comment' }),
  ).toHaveCount(0);
  await logOut(page);

  // Nobody else sees it.
  await signUp(page, stranger);
  await page.goto(postPath);
  await expect(rowOf('by the commenter')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Delete comment' }),
  ).toHaveCount(0);
  await logOut(page);

  // Deleting removes that comment only.
  await logIn(page, commenter);
  await page.goto(postPath);
  await rowOf('by the commenter')
    .getByRole('button', { name: 'Delete comment' })
    .click();
  await expect(rowOf('by the commenter')).toHaveCount(0);
  await expect(rowOf('by the post author')).toBeVisible();
  await page.reload();
  await expect(rowOf('by the commenter')).toHaveCount(0);
  await expect(rowOf('by the post author')).toBeVisible();
});

test('22 deleting a commented post removes the post and its thread from the profile and the post page', async ({
  page,
}, testInfo) => {
  const author = newUser(testInfo, 1);
  const title = `Commented post ${testInfo.testId}`;
  const { userId } = await authorWithPost(page, author, title);
  await reply(card(page, title), 'a comment that must go too');
  await expect(
    card(page, title).getByText('a comment that must go too'),
  ).toBeVisible();
  const postPath = await openPostPage(page, title);
  await page.getByRole('button', { name: 'Delete post' }).click();
  await expect(page.getByText('Post not found')).toBeVisible();
  await visitProfile(page, userId);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(card(page, title)).toHaveCount(0);
  await expect(page.getByText('a comment that must go too')).toHaveCount(0);
  await page.goto(postPath);
  await expect(page.getByText('Post not found')).toBeVisible();
  await expect(page.getByText('a comment that must go too')).toHaveCount(0);
});

test('34 all comments are open on /post/:id', async ({ page }, testInfo) => {
  const title = `Post page thread ${testInfo.testId}`;
  await authorWithPost(page, newUser(testInfo), title);
  const profileThread = card(page, title);
  await reply(profileThread, 'open one');
  await reply(profileThread, 'open two');
  await reply(profileThread, 'open three');
  await expect(
    profileThread.getByRole('button', { name: 'More comments' }),
  ).toBeVisible();
  await openPostPage(page, title);
  const post = page.getByRole('article');
  await expect(post.getByText('open one')).toBeVisible();
  await expect(post.getByText('open two')).toBeVisible();
  await expect(post.getByText('open three')).toBeVisible();
  await expect(post.getByRole('button', { name: 'More comments' })).toHaveCount(
    0,
  );
  const items = post.getByRole('listitem');
  await expect(items.nth(0)).toContainText('open one');
  await expect(items.nth(1)).toContainText('open two');
  await expect(items.nth(2)).toContainText('open three');
  // The reply box works on the post page too, and the new comment is open.
  await reply(post, 'open four from the post page');
  await expect(items).toHaveCount(4);
  await expect(items.nth(3)).toContainText('open four from the post page');
  await page.reload();
  await expect(page.getByRole('article').getByRole('listitem')).toHaveCount(4);
});
