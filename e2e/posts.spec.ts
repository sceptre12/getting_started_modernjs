// Behaviours owned by mfe-posts: 21, 22, 27, 28, 29, 34, plus the parts of 7
// and 30 that need cards. Posts are made through the real compose forms and
// reached by clicking (own profile) or by the profile URL of a user whose id
// came from that user's own sign-up.
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import {
  card,
  logIn,
  logOut,
  newUser,
  openOwnProfile,
  pngFile,
  signUp,
  wavFile,
  type TestUser,
} from './support';

async function submitCompose(page: Page) {
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function textPost(
  page: Page,
  title: string,
  subject = `Subject of ${title}`,
  body = `Body of ${title}`,
) {
  await page.goto('/compose/text');
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Subject').fill(subject);
  await page.getByLabel('Body').fill(body);
  await submitCompose(page);
}

async function filePost(page: Page, kind: 'image' | 'audio', title: string) {
  await page.goto(`/compose/${kind}`);
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Subject').fill(`Subject of ${title}`);
  const file = kind === 'image' ? pngFile() : wavFile();
  await page
    .getByLabel(kind === 'image' ? 'Image file' : 'Audio file')
    .setInputFiles(file);
  await submitCompose(page);
}

const fullName = (u: TestUser) => `${u.firstName} ${u.lastName}`;

async function signUpFresh(page: Page, testInfo: TestInfo, n: number) {
  const user = newUser(testInfo, n);
  const id = await signUp(page, user);
  return { user, id };
}

test('07 /post/:id shows the card after a direct load and a reload', async ({
  page,
}, testInfo) => {
  await signUpFresh(page, testInfo, 1);
  await textPost(page, 'Reload me');
  await openOwnProfile(page);
  await card(page, 'Reload me')
    .getByRole('link', { name: 'Reload me' })
    .click();
  await expect(page).toHaveURL(/\/post\/[^/]+$/);
  const postUrl = page.url();
  await page.reload();
  await expect(page).toHaveURL(postUrl);
  await expect(card(page, 'Reload me')).toBeVisible();
});

test('21 post card shows title, subject, source, body, notes and actions', async ({
  page,
}, testInfo) => {
  const { user } = await signUpFresh(page, testInfo, 1);
  await textPost(page, 'Text one', 'Text subject', 'Text body words');
  await filePost(page, 'image', 'Image one');
  await filePost(page, 'audio', 'Audio one');
  await openOwnProfile(page);

  const text = card(page, 'Text one');
  await expect(text.getByRole('heading', { name: 'Text one' })).toBeVisible();
  await expect(text.getByText('Text subject')).toBeVisible();
  await expect(text.getByText(`Source ${fullName(user)}`)).toBeVisible();
  await expect(text.getByText('Text body words')).toBeVisible();
  await expect(text.getByText('0 notes')).toBeVisible();
  await expect(text.getByRole('button', { name: 'Like' })).toBeVisible();
  await expect(text.getByRole('button', { name: 'Delete post' })).toBeVisible();

  const image = card(page, 'Image one');
  await expect(image.locator('img')).toBeVisible();
  await expect(image.getByText(`Source ${fullName(user)}`)).toBeVisible();
  await expect(image.getByText('0 notes')).toBeVisible();

  const audio = card(page, 'Audio one');
  await expect(audio.locator('audio[controls]')).toHaveCount(1);
  await expect(audio.getByText('0 notes')).toBeVisible();
});

test('21 like and reblog are toggle buttons with aria-pressed; no Reblog on an own post', async ({
  page,
}, testInfo) => {
  const { id: authorId } = await signUpFresh(page, testInfo, 1);
  await textPost(page, 'Pressable');
  await openOwnProfile(page);
  const own = card(page, 'Pressable');
  await expect(own.getByRole('button', { name: 'Like' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(own.getByRole('button', { name: 'Reblog' })).toHaveCount(0);
  await logOut(page);

  await signUpFresh(page, testInfo, 2);
  await page.goto(`/user/${authorId}`);
  const other = card(page, 'Pressable');
  await expect(other.getByRole('button', { name: 'Like' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(other.getByRole('button', { name: 'Reblog' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(other.getByRole('button', { name: 'Delete post' })).toHaveCount(
    0,
  );
});

test('22 only the author sees Delete post; deleting removes the post everywhere', async ({
  page,
}, testInfo) => {
  const { user: author, id: authorId } = await signUpFresh(page, testInfo, 1);
  await textPost(page, 'Doomed post');
  await openOwnProfile(page);
  const own = card(page, 'Doomed post');
  await expect(own.getByRole('button', { name: 'Delete post' })).toBeVisible();
  const href = await own
    .getByRole('link', { name: 'Doomed post' })
    .getAttribute('href');
  expect(href).toMatch(/^\/post\/.+/);
  await logOut(page);

  const { user: reblogger } = await signUpFresh(page, testInfo, 2);
  await page.goto(`/user/${authorId}`);
  const seen = card(page, 'Doomed post');
  await expect(seen).toBeVisible();
  await expect(seen.getByRole('button', { name: 'Delete post' })).toHaveCount(
    0,
  );
  await seen.getByRole('button', { name: 'Reblog' }).click();
  await openOwnProfile(page);
  await expect(card(page, 'Doomed post')).toBeVisible();
  await logOut(page);

  await logIn(page, author);
  const mine = card(page, 'Doomed post');
  await expect(mine).toBeVisible();
  await mine.getByRole('button', { name: 'Delete post' }).click();
  await expect(card(page, 'Doomed post')).toHaveCount(0);
  await page.goto(href as string);
  await expect(page.getByText('Post not found')).toBeVisible();
  await expect(card(page, 'Doomed post')).toHaveCount(0);
  await logOut(page);

  await logIn(page, reblogger);
  await expect(page).toHaveURL(/\/user\/[^/]+$/);
  await expect(card(page, 'Doomed post')).toHaveCount(0);
});

test('27 like toggles and the pressed state and notes persist across reload and logout', async ({
  page,
}, testInfo) => {
  const { id: authorId } = await signUpFresh(page, testInfo, 1);
  await textPost(page, 'Likeable');
  await logOut(page);

  const { user: fan } = await signUpFresh(page, testInfo, 2);
  await page.goto(`/user/${authorId}`);
  const target = () => card(page, 'Likeable');
  const like = () => target().getByRole('button', { name: 'Like' });
  await expect(target().getByText('0 notes')).toBeVisible();
  await like().click();
  await expect(like()).toHaveAttribute('aria-pressed', 'true');
  await expect(target().getByText('1 notes')).toBeVisible();

  await page.reload();
  await expect(like()).toHaveAttribute('aria-pressed', 'true');
  await expect(target().getByText('1 notes')).toBeVisible();

  await logOut(page);
  await logIn(page, fan);
  await page.goto(`/user/${authorId}`);
  await expect(like()).toHaveAttribute('aria-pressed', 'true');
  await expect(target().getByText('1 notes')).toBeVisible();

  await like().click();
  await expect(like()).toHaveAttribute('aria-pressed', 'false');
  await expect(target().getByText('0 notes')).toBeVisible();
});

test('28 reblog toggles on other users posts and shows on the reblogger profile marked "Reblogged by"', async ({
  page,
}, testInfo) => {
  const { user: author, id: authorId } = await signUpFresh(page, testInfo, 1);
  await textPost(page, 'Reblog target');
  await logOut(page);

  const { user: fan } = await signUpFresh(page, testInfo, 2);
  await page.goto(`/user/${authorId}`);
  const original = () => card(page, 'Reblog target');
  const reblog = () => original().getByRole('button', { name: 'Reblog' });
  await reblog().click();
  await expect(reblog()).toHaveAttribute('aria-pressed', 'true');
  await expect(original().getByText('1 notes')).toBeVisible();

  await openOwnProfile(page);
  const reblogged = card(page, 'Reblog target');
  await expect(
    reblogged.getByText(`Reblogged by ${fullName(fan)}`),
  ).toBeVisible();
  await expect(reblogged.getByText(`Source ${fullName(author)}`)).toBeVisible();

  await page.reload();
  await expect(
    card(page, 'Reblog target').getByText(`Reblogged by ${fullName(fan)}`),
  ).toBeVisible();

  await page.goto(`/user/${authorId}`);
  await reblog().click();
  await expect(reblog()).toHaveAttribute('aria-pressed', 'false');
  await expect(original().getByText('0 notes')).toBeVisible();
  await openOwnProfile(page);
  await expect(card(page, 'Reblog target')).toHaveCount(0);
});

test('29 notes count is likes plus reblogs and updates at once', async ({
  page,
}, testInfo) => {
  const { id: authorId } = await signUpFresh(page, testInfo, 1);
  await textPost(page, 'Count me');
  await logOut(page);

  await signUpFresh(page, testInfo, 2);
  await page.goto(`/user/${authorId}`);
  const target = () => card(page, 'Count me');
  await expect(target().getByText('0 notes')).toBeVisible();
  await target().getByRole('button', { name: 'Like' }).click();
  await expect(target().getByText('1 notes')).toBeVisible();
  await target().getByRole('button', { name: 'Reblog' }).click();
  await expect(target().getByText('2 notes')).toBeVisible();
  await target().getByRole('button', { name: 'Like' }).click();
  await expect(target().getByText('1 notes')).toBeVisible();
  await target().getByRole('button', { name: 'Reblog' }).click();
  await expect(target().getByText('0 notes')).toBeVisible();
});

test('30 the profile lists the posts and reblogs of the user newest first', async ({
  page,
}, testInfo) => {
  const { id: authorId } = await signUpFresh(page, testInfo, 1);
  await textPost(page, 'First written');
  await textPost(page, 'Second written');
  await openOwnProfile(page);
  const headings = page.getByRole('article').getByRole('heading');
  await expect(headings).toHaveText(['Second written', 'First written']);
  await logOut(page);

  const { user: fan } = await signUpFresh(page, testInfo, 2);
  await textPost(page, 'Fan own post');
  await page.goto(`/user/${authorId}`);
  await card(page, 'First written')
    .getByRole('button', { name: 'Reblog' })
    .click();
  await openOwnProfile(page);
  await expect(headings).toHaveText(['First written', 'Fan own post']);
  await expect(
    card(page, 'First written').getByText(`Reblogged by ${fullName(fan)}`),
  ).toBeVisible();
});

test('34 the card heading opens /post/:id with one post and its own actions working', async ({
  page,
}, testInfo) => {
  await signUpFresh(page, testInfo, 1);
  await textPost(page, 'Open me');
  await textPost(page, 'Another one');
  await openOwnProfile(page);
  const profileUrl = page.url();
  await card(page, 'Open me').getByRole('link', { name: 'Open me' }).click();
  await expect(page).toHaveURL(/\/post\/[^/]+$/);
  expect(page.url()).not.toBe(profileUrl);

  await expect(page.getByRole('article')).toHaveCount(1);
  const only = card(page, 'Open me');
  await expect(only).toBeVisible();
  await expect(only.getByRole('button', { name: 'Reblog' })).toHaveCount(0);
  const like = only.getByRole('button', { name: 'Like' });
  await like.click();
  await expect(like).toHaveAttribute('aria-pressed', 'true');
  await expect(only.getByText('1 notes')).toBeVisible();

  await only.getByRole('button', { name: 'Delete post' }).click();
  await expect(page.getByText('Post not found')).toBeVisible();
  await openOwnProfile(page);
  await expect(card(page, 'Open me')).toHaveCount(0);
  await expect(card(page, 'Another one')).toBeVisible();
});

test('34 on /post/:id another user can like and reblog but not delete', async ({
  page,
}, testInfo) => {
  const { id: authorId } = await signUpFresh(page, testInfo, 1);
  await textPost(page, 'Shared post');
  await logOut(page);

  await signUpFresh(page, testInfo, 2);
  await page.goto(`/user/${authorId}`);
  await card(page, 'Shared post')
    .getByRole('link', { name: 'Shared post' })
    .click();
  await expect(page).toHaveURL(/\/post\/[^/]+$/);
  const only = card(page, 'Shared post');
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(only.getByRole('button', { name: 'Delete post' })).toHaveCount(
    0,
  );
  await only.getByRole('button', { name: 'Like' }).click();
  await expect(only.getByRole('button', { name: 'Like' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await only.getByRole('button', { name: 'Reblog' }).click();
  await expect(only.getByRole('button', { name: 'Reblog' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(only.getByText('2 notes')).toBeVisible();
});
