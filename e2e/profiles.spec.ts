import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { callShared } from './helpers/shared';

// Behaviours 28 and 30-32 of mfe_profiles (contracts/ui-names.md, contracts/data-model.md).
//
// Setup-only seeding (never the action under test): `callShared` calls `createUser`, `createPost`,
// `toggleReblog`, `follow` and `setSession` of `@funglr/shared` in page context to create users,
// posts, a reblog and follows, and to sign a user in. Every action under test (opening a profile,
// Follow, Unfollow, reload, following a link on /people) is a real Playwright locator or navigation
// action. The base URL comes from E2E_BASE_URL (playwright.config.ts), never a port.

type Person = { id: string; firstName: string; lastName: string };
type SeededPost = { id: string; title: string };

function uniqueId(): string {
  return `${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
}

/** Lets the next seeded record get a later millisecond timestamp than the previous one. */
async function tick(page: Page): Promise<void> {
  await page.waitForTimeout(15);
}

/** Loads a federated route so the shared repository is reachable; no user is signed in yet. */
async function loadApp(page: Page): Promise<void> {
  await page.goto('/people');
  await expect(page.locator('#root')).not.toBeEmpty();
}

async function createPerson(
  page: Page,
  firstName: string,
  lastName: string,
): Promise<Person> {
  const user = await callShared<Person | string>(page, 'createUser', {
    firstName,
    lastName,
    email: `${firstName.toLowerCase()}-${uniqueId()}@example.com`,
    password: 'profiles-pass-1',
  });
  if (typeof user === 'string') {
    throw new Error(`createUser refused the seed user: ${user}`);
  }
  await tick(page);
  return user;
}

async function createTextPost(
  page: Page,
  author: Person,
  title: string,
): Promise<SeededPost> {
  const post = await callShared<SeededPost>(page, 'createPost', {
    kind: 'text',
    authorId: author.id,
    title,
    subject: `Subject of ${title}`,
    body: `Body of ${title}`,
  });
  await tick(page);
  return post;
}

async function signInAs(page: Page, user: Person): Promise<void> {
  await callShared(page, 'setSession', user.id);
}

const fullName = (user: Person) => `${user.firstName} ${user.lastName}`;

test("28 a reblog shows on the reblogger's profile marked Reblogged by <name> and credited to the original author", async ({
  page,
}) => {
  await loadApp(page);
  const author = await createPerson(page, 'Ada', 'Author');
  const reblogger = await createPerson(page, 'Rob', 'Reblogger');
  const viewer = await createPerson(page, 'Vera', 'Viewer');
  const original = await createTextPost(page, author, 'An original thought');
  await callShared(page, 'toggleReblog', original.id, reblogger.id);
  await signInAs(page, viewer);

  await page.goto(`/user/${reblogger.id}`);
  await expect(
    page.getByRole('heading', { name: fullName(reblogger) }),
  ).toBeVisible();
  const card = page
    .getByRole('article')
    .filter({ hasText: 'An original thought' });
  await expect(card).toHaveCount(1);
  await expect(card).toContainText(`Reblogged by ${fullName(reblogger)}`);
  await expect(card).toContainText(`Source ${fullName(author)}`);

  await page.goto(`/user/${author.id}`);
  const own = page
    .getByRole('article')
    .filter({ hasText: 'An original thought' });
  await expect(own).toHaveCount(1);
  await expect(own).not.toContainText('Reblogged by');
});

test('30 a profile shows posts and reblogs newest first with follower and following counts', async ({
  page,
}) => {
  await loadApp(page);
  const ada = await createPerson(page, 'Ada', 'Author');
  const ben = await createPerson(page, 'Ben', 'Brooks');
  const cy = await createPerson(page, 'Cy', 'Cole');
  await createTextPost(page, ada, 'Ada first post');
  const others = await createTextPost(page, ben, 'Ben post reblogged by Ada');
  await callShared(page, 'toggleReblog', others.id, ada.id);
  await tick(page);
  await createTextPost(page, ada, 'Ada last post');
  await callShared(page, 'follow', ben.id, ada.id);
  await callShared(page, 'follow', cy.id, ada.id);
  await callShared(page, 'follow', ada.id, ben.id);
  await signInAs(page, cy);

  await page.goto(`/user/${ada.id}`);
  await expect(
    page.getByRole('heading', { name: fullName(ada) }),
  ).toBeVisible();
  await expect(page.getByText('2 followers')).toBeVisible();
  await expect(page.getByText('1 following')).toBeVisible();
  const cards = page.getByRole('article');
  await expect(cards).toHaveCount(3);
  await expect(cards.nth(0)).toContainText('Ada last post');
  await expect(cards.nth(1)).toContainText('Ben post reblogged by Ada');
  await expect(cards.nth(1)).toContainText(`Reblogged by ${fullName(ada)}`);
  await expect(cards.nth(2)).toContainText('Ada first post');
});

test('31 Follow turns into Unfollow, updates the follower count and persists after reload, then Unfollow reverses it', async ({
  page,
}) => {
  await loadApp(page);
  const target = await createPerson(page, 'Tess', 'Target');
  const me = await createPerson(page, 'Mia', 'Me');
  await signInAs(page, me);

  await page.goto(`/user/${target.id}`);
  await expect(page.getByText('0 followers')).toBeVisible();
  await page.getByRole('button', { name: 'Follow', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Unfollow', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('1 followers')).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Unfollow', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('1 followers')).toBeVisible();

  await page.getByRole('button', { name: 'Unfollow', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Follow', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('0 followers')).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Follow', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('0 followers')).toBeVisible();
});

test('32 the own profile has no Follow or Unfollow button', async ({
  page,
}) => {
  await loadApp(page);
  const me = await createPerson(page, 'Olga', 'Owner');
  const other = await createPerson(page, 'Pat', 'Peer');
  await signInAs(page, me);

  await page.goto(`/user/${other.id}`);
  await expect(
    page.getByRole('button', { name: 'Follow', exact: true }),
  ).toBeVisible();

  await page.goto(`/user/${me.id}`);
  await expect(page.getByRole('heading', { name: fullName(me) })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Follow', exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Unfollow', exact: true }),
  ).toHaveCount(0);
});

test('32 /people lists the other users with links to their profiles', async ({
  page,
}) => {
  await loadApp(page);
  const me = await createPerson(page, 'Quin', 'Self');
  const first = await createPerson(page, 'Rae', 'First');
  const second = await createPerson(page, 'Sol', 'Second');
  await signInAs(page, me);

  await page.goto('/people');
  await expect(page.getByRole('link', { name: fullName(first) })).toBeVisible();
  await expect(
    page.getByRole('link', { name: fullName(second) }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: fullName(me), exact: true }),
  ).toHaveCount(0);

  await page.getByRole('link', { name: fullName(second) }).click();
  await expect(page).toHaveURL(new RegExp(`/user/${second.id}$`));
  await expect(
    page.getByRole('heading', { name: fullName(second) }),
  ).toBeVisible();
});
