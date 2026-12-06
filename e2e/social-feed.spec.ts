import { expect, Locator, Page, test } from '@playwright/test';

import {
  comment,
  createTextPost,
  follow,
  like,
  logIn,
  logOut,
  personRow,
  postCard,
  reblog,
  signUp,
  TestUser,
  uniqueUser,
  unfollow,
} from './support';

// Brief items 30-35: profile, people, follow, feed, post detail, reactivity.
// Each test starts in a fresh browser context, so storage is empty and every
// account and post below is created through the UI with real clicks and typing.

const EMPTY_FEED = 'Nothing here yet. Follow someone or write a post.';

interface Account {
  user: TestUser;
  id: string;
  name: string;
}

test.beforeEach(() => {
  // Several accounts and posts are created through the UI in one test.
  test.setTimeout(120_000);
});

let titleCounter = 0;

// A title that is unique per call and never a substring of another title
// (the post card is found by its heading name, which matches as a substring).
function uniqueTitle(label: string): string {
  titleCounter += 1;
  return `${label}-${Date.now().toString(36)}-n${titleCounter}x`;
}

async function register(page: Page, label: string): Promise<Account> {
  const user = uniqueUser(label);
  await signUp(page, user);
  const match = /\/user\/([^/]+)$/.exec(page.url());
  expect(match, 'sign up lands on the own profile').not.toBeNull();
  return {
    user,
    id: match ? match[1] : '',
    name: `${user.firstName} ${user.lastName}`,
  };
}

async function signIn(page: Page, account: Account): Promise<void> {
  await logIn(page, account.user);
  await expect(page).toHaveURL(new RegExp(`/user/${account.id}$`));
}

async function publish(page: Page, title: string): Promise<void> {
  await createTextPost(page, {
    title,
    subject: `${title} subject`,
    body: `${title} body`,
  });
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(postCard(page, title)).toBeVisible();
}

// The post titles of every card on the page, top to bottom.
function cardTitles(page: Page): Locator {
  return page.getByRole('article').getByRole('heading', { level: 2 });
}

function nav(page: Page): Locator {
  return page.getByRole('navigation');
}

// In-app navigation through the header, never a full page load.
async function goTo(page: Page, linkName: string, url: RegExp): Promise<void> {
  await nav(page).getByRole('link', { name: linkName }).click();
  await expect(page).toHaveURL(url);
}

function heading(page: Page, name: string): Locator {
  return page.getByRole('heading', { level: 1, name, exact: true });
}

function text(scope: Page | Locator, value: string): Locator {
  return scope.getByText(value, { exact: true });
}

// Counts full page loads, so a test can show a change appeared without one.
function countLoads(page: Page): { count: number } {
  const state = { count: 0 };
  page.on('load', () => {
    state.count += 1;
  });
  return state;
}

// There is no link to /post/:postId in the UI, so the id is read (read only)
// from the app's own IndexedDB store of posts (storage.md ST-1, ST-2).
async function postIdByTitle(page: Page, title: string): Promise<string> {
  return page.evaluate(
    wanted =>
      new Promise<string>((resolve, reject) => {
        const opening = indexedDB.open('funglr');
        opening.onerror = () => reject(new Error('cannot open funglr'));
        opening.onsuccess = () => {
          const db = opening.result;
          const reading = db
            .transaction('posts', 'readonly')
            .objectStore('posts')
            .getAll();
          reading.onerror = () => {
            db.close();
            reject(new Error('cannot read posts'));
          };
          reading.onsuccess = () => {
            db.close();
            const rows = reading.result as { id: string; title: string }[];
            const hit = rows.find(row => row.title === wanted);
            if (hit) {
              resolve(hit.id);
            } else {
              reject(new Error('post not found in storage'));
            }
          };
        };
      }),
    title,
  );
}

test('30 profile shows the full name, counts, and posts and reblogs newest first', async ({
  page,
}) => {
  const first = uniqueTitle('Alpha');
  const second = uniqueTitle('Bravo');
  const own = uniqueTitle('Charlie');
  const newest = uniqueTitle('Delta');

  const author = await register(page, 'Ann');
  await publish(page, first);
  await publish(page, second);
  await logOut(page);

  const reader = await register(page, 'Bob');
  await publish(page, own);
  await page.goto(`/user/${author.id}`);
  await reblog(postCard(page, second));
  await publish(page, newest);

  await page.goto(`/user/${reader.id}`);
  await expect(heading(page, reader.name)).toBeVisible();
  await expect(text(page, '0 followers')).toBeVisible();
  await expect(text(page, '0 following')).toBeVisible();
  // The newest own post first, then the reblog, then the older own post.
  await expect(cardTitles(page)).toHaveText([newest, second, own]);
  const reblogged = postCard(page, second);
  await expect(
    reblogged.getByText(`Reblogged by ${reader.name}`),
  ).toBeVisible();
  await expect(reblogged.getByText(`Source ${author.name}`)).toBeVisible();
  await expect(
    postCard(page, own).getByText(`Source ${reader.name}`),
  ).toBeVisible();
  await expect(postCard(page, own).getByText('Reblogged by')).toHaveCount(0);

  // The other profile lists only that user's own posts, newest first.
  await page.goto(`/user/${author.id}`);
  await expect(heading(page, author.name)).toBeVisible();
  await expect(cardTitles(page)).toHaveText([second, first]);
});

test('31 follow and unfollow toggle, counts update at once and persist, no self-follow', async ({
  page,
}) => {
  const target = await register(page, 'Cora');
  await logOut(page);
  const viewer = await register(page, 'Dan');
  const toggle = (name: 'Follow' | 'Unfollow'): Locator =>
    page.getByRole('button', { name, exact: true });

  await page.goto(`/user/${target.id}`);
  await expect(heading(page, target.name)).toBeVisible();
  await expect(text(page, '0 followers')).toBeVisible();
  await expect(toggle('Follow')).toBeVisible();

  await toggle('Follow').click();
  await expect(toggle('Unfollow')).toBeVisible();
  await expect(text(page, '1 followers')).toBeVisible();

  // It persists after a reload.
  await page.reload();
  await expect(heading(page, target.name)).toBeVisible();
  await expect(toggle('Unfollow')).toBeVisible();
  await expect(text(page, '1 followers')).toBeVisible();

  // The viewer's own profile counts the follow.
  await goTo(page, 'Profile page', new RegExp(`/user/${viewer.id}$`));
  await expect(heading(page, viewer.name)).toBeVisible();
  await expect(text(page, '1 following')).toBeVisible();
  // No self-follow: the own profile has neither button.
  await expect(toggle('Follow')).toHaveCount(0);
  await expect(toggle('Unfollow')).toHaveCount(0);

  // It persists after logout and login, seen by the followed user.
  await logOut(page);
  await signIn(page, target);
  await expect(text(page, '1 followers')).toBeVisible();
  await logOut(page);
  await signIn(page, viewer);

  // Unfollow toggles back and persists.
  await page.goto(`/user/${target.id}`);
  await toggle('Unfollow').click();
  await expect(toggle('Follow')).toBeVisible();
  await expect(text(page, '0 followers')).toBeVisible();
  await page.reload();
  await expect(toggle('Follow')).toBeVisible();
  await expect(text(page, '0 followers')).toBeVisible();
});

test('32 people lists every other user with a profile link and Follow or Unfollow', async ({
  page,
}) => {
  const first = await register(page, 'Eve');
  await logOut(page);
  const second = await register(page, 'Finn');
  await logOut(page);
  const viewer = await register(page, 'Gus');

  await page.goto('/people');
  await expect(heading(page, 'People')).toBeVisible();
  const firstRow = personRow(page, first.name);
  const secondRow = personRow(page, second.name);
  await expect(firstRow).toHaveCount(1);
  await expect(secondRow).toHaveCount(1);
  await expect(personRow(page, viewer.name)).toHaveCount(0);
  await expect(
    firstRow.getByRole('link', { name: first.name, exact: true }),
  ).toHaveAttribute('href', `/user/${first.id}`);
  await expect(
    secondRow.getByRole('link', { name: second.name, exact: true }),
  ).toHaveAttribute('href', `/user/${second.id}`);
  await expect(
    firstRow.getByRole('button', { name: 'Follow', exact: true }),
  ).toBeVisible();

  await follow(page, first.name);
  await expect(
    secondRow.getByRole('button', { name: 'Follow', exact: true }),
  ).toBeVisible();

  // The link opens that user's profile; coming back, the follow is kept.
  await firstRow.getByRole('link', { name: first.name, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/user/${first.id}$`));
  await expect(heading(page, first.name)).toBeVisible();
  await goTo(page, 'People', /\/people$/);
  await expect(
    personRow(page, first.name).getByRole('button', {
      name: 'Unfollow',
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(
    personRow(page, first.name).getByRole('button', {
      name: 'Unfollow',
      exact: true,
    }),
  ).toBeVisible();

  await unfollow(page, first.name);
});

test('32 people shows a message when there is no other user', async ({
  page,
}) => {
  await register(page, 'Hal');
  await page.goto('/people');
  await expect(text(page, 'No other people yet')).toBeVisible();
});

test('33 dashboard feed lists own posts and reblogs and followed items newest first, unfollow removes them, empty feed shows a message', async ({
  page,
}) => {
  const fromOther = uniqueTitle('Hotel');
  const fromFollowed = uniqueTitle('India');
  const own = uniqueTitle('Juliet');
  const later = uniqueTitle('Kilo');

  const viewer = await register(page, 'Ivy');
  await page.goto('/dashboard');
  await expect(text(page, EMPTY_FEED)).toBeVisible();
  await logOut(page);

  await register(page, 'Jon');
  await publish(page, fromOther);
  await logOut(page);

  const followed = await register(page, 'Kai');
  await publish(page, fromFollowed);
  await logOut(page);

  await signIn(page, viewer);
  await publish(page, own);
  await page.goto(`/user/${followed.id}`);
  await reblog(postCard(page, fromFollowed));
  await logOut(page);

  await signIn(page, followed);
  await publish(page, later);
  await logOut(page);

  await signIn(page, viewer);
  await follow(page, followed.name);
  await page.goto('/dashboard');
  // Newest first: the followed user's new post, the viewer's own reblog, the
  // viewer's own post, then the followed user's first post.
  await expect(cardTitles(page)).toHaveText([
    later,
    fromFollowed,
    own,
    fromFollowed,
  ]);
  await expect(
    page
      .getByRole('article')
      .filter({ hasText: `Reblogged by ${viewer.name}` }),
  ).toHaveCount(1);
  await expect(
    page.getByRole('article').filter({ hasText: `Source ${followed.name}` }),
  ).toHaveCount(3);
  // A post by someone who is not followed never shows.
  await expect(postCard(page, fromOther)).toHaveCount(0);
  await expect(text(page, EMPTY_FEED)).toHaveCount(0);

  // Unfollowing removes that user's own items; the viewer's own reblog stays.
  await unfollow(page, followed.name);
  await page.goto('/dashboard');
  await expect(cardTitles(page)).toHaveText([fromFollowed, own]);
  await expect(postCard(page, later)).toHaveCount(0);
  await expect(
    postCard(page, fromFollowed).getByText(`Reblogged by ${viewer.name}`),
  ).toBeVisible();
});

test('34 post detail opens one post with all comments open and every action working', async ({
  page,
}) => {
  const title = uniqueTitle('Lima');
  const replies = [
    `${title}-reply-one`,
    `${title}-reply-two`,
    `${title}-reply-three`,
  ];

  const author = await register(page, 'Lee');
  await publish(page, title);
  await logOut(page);

  const guest = await register(page, 'Mia');
  const postId = await postIdByTitle(page, title);
  await page.goto(`/post/${postId}`);
  const card = postCard(page, title);
  await expect(card).toBeVisible();
  await expect(card.getByText(`Source ${author.name}`)).toBeVisible();
  await expect(card.getByText(`${title} subject`)).toBeVisible();
  await expect(card.getByText(`${title} body`)).toBeVisible();
  await expect(text(card, '0 notes')).toBeVisible();

  // Comment: every new comment shows at once without opening "More comments".
  await comment(card, replies[0]);
  await comment(card, replies[1]);
  await comment(card, replies[2]);
  const items = card.getByRole('listitem');
  await expect(items).toHaveCount(3);
  await expect(items).toHaveText([
    new RegExp(replies[0]),
    new RegExp(replies[1]),
    new RegExp(replies[2]),
  ]);
  await expect(card.getByText(guest.name).first()).toBeVisible();
  // More comments is open on the post page; it collapses and re-expands.
  const more = card.getByRole('button', { name: 'More comments' });
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  await more.click();
  await expect(more).toHaveAttribute('aria-expanded', 'false');
  await expect(items).toHaveCount(1);
  await expect(card.getByText(replies[0])).toBeVisible();
  await expect(card.getByText(replies[2])).toHaveCount(0);
  await more.click();
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  await expect(items).toHaveCount(3);

  // Like and Reblog toggle on and off and the notes count follows.
  const likeButton = card.getByRole('button', { name: 'Like' });
  const reblogButton = card.getByRole('button', { name: 'Reblog' });
  await like(card);
  await expect(text(card, '1 notes')).toBeVisible();
  await likeButton.click();
  await expect(likeButton).toHaveAttribute('aria-pressed', 'false');
  await expect(text(card, '0 notes')).toBeVisible();
  await like(card);
  await expect(text(card, '1 notes')).toBeVisible();
  await reblog(card);
  await expect(text(card, '2 notes')).toBeVisible();
  await reblogButton.click();
  await expect(reblogButton).toHaveAttribute('aria-pressed', 'false');
  await expect(text(card, '1 notes')).toBeVisible();

  // Delete comment removes that comment only.
  await items
    .filter({ hasText: replies[1] })
    .getByRole('button', { name: 'Delete comment' })
    .click();
  await expect(items).toHaveCount(2);
  await expect(card.getByText(replies[1])).toHaveCount(0);
  await expect(card.getByText(replies[0])).toBeVisible();
  await expect(card.getByText(replies[2])).toBeVisible();

  // After a reload the post is open with all comments, the pressed Like and
  // the Reblog that stays off.
  await page.reload();
  await expect(card.getByText(replies[0])).toBeVisible();
  await expect(card.getByText(replies[2])).toBeVisible();
  await expect(card.getByRole('button', { name: 'Like' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(card.getByRole('button', { name: 'Reblog' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(text(card, '1 notes')).toBeVisible();

  // The post's author sees Delete post, no Reblog, and may delete a comment.
  await logOut(page);
  await signIn(page, author);
  await page.goto(`/post/${postId}`);
  await expect(card).toBeVisible();
  await expect(card.getByRole('button', { name: 'Reblog' })).toHaveCount(0);
  await expect(card.getByRole('button', { name: 'Delete post' })).toBeVisible();
  await card
    .getByRole('listitem')
    .filter({ hasText: replies[2] })
    .getByRole('button', { name: 'Delete comment' })
    .click();
  await expect(card.getByText(replies[2])).toHaveCount(0);
  await expect(card.getByText(replies[0])).toBeVisible();

  await card.getByRole('button', { name: 'Delete post' }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Post not found' }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Post not found' }),
  ).toBeVisible();
});

test('35 a new post shows in the feed and the profile without a full page load and after a reload', async ({
  page,
}) => {
  const title = uniqueTitle('November');
  await register(page, 'Ned');
  const loads = countLoads(page);

  await goTo(page, 'User Dashboard', /\/dashboard$/);
  await expect(text(page, EMPTY_FEED)).toBeVisible();
  await page
    .getByRole('region', { name: 'Compose' })
    .getByRole('button', { name: 'Text' })
    .click();
  await expect(page).toHaveURL(/\/compose\/text$/);
  const form = page.locator('form');
  await form.getByLabel('Title').fill(title);
  await form.getByLabel('Subject').fill(`${title} subject`);
  await form.getByLabel('Body').fill(`${title} body`);
  await form.getByRole('button', { name: 'Submit' }).click();

  // The compose MFE wrote it on /compose/text, which shows no feed, so the
  // feed MFE is checked after in-app navigation back (no full page load).
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(postCard(page, title)).toBeVisible();
  await expect(text(page, EMPTY_FEED)).toHaveCount(0);
  await goTo(page, 'Profile page', /\/user\/[^/]+$/);
  await expect(postCard(page, title)).toBeVisible();
  expect(loads.count, 'no full page load until here').toBe(0);

  await page.reload();
  await expect(postCard(page, title)).toBeVisible();
  await goTo(page, 'User Dashboard', /\/dashboard$/);
  await expect(postCard(page, title)).toBeVisible();
});

test('35 a new comment shows at once on the card, on the profile without a full page load and after a reload', async ({
  page,
}) => {
  const title = uniqueTitle('Oscar');
  const reply = `${title}-reply`;
  await register(page, 'Oona');
  await publish(page, title);
  const loads = countLoads(page);

  const card = postCard(page, title);
  await comment(card, reply);
  await expect(card.getByText(reply)).toBeVisible();
  // Limit: only the comments MFE shows comments, and no page hosts a second MFE
  // that reads them, so the profile MFE page is checked after in-app navigation.
  await goTo(page, 'Profile page', /\/user\/[^/]+$/);
  await expect(postCard(page, title).getByText(reply)).toBeVisible();
  expect(loads.count, 'no full page load until here').toBe(0);

  await page.reload();
  await expect(postCard(page, title).getByText(reply)).toBeVisible();
  await goTo(page, 'User Dashboard', /\/dashboard$/);
  await expect(postCard(page, title).getByText(reply)).toBeVisible();
});

test('35 a like shows at once on the card, on the profile without a full page load and after a reload', async ({
  page,
}) => {
  const title = uniqueTitle('Papa');
  await register(page, 'Pam');
  await publish(page, title);
  const loads = countLoads(page);

  const card = postCard(page, title);
  await expect(text(card, '0 notes')).toBeVisible();
  await like(card);
  await expect(text(card, '1 notes')).toBeVisible();
  // Limit: no other MFE on the dashboard reads likes, so the profile page is
  // checked after in-app navigation (no full page load), not on one page.
  await goTo(page, 'Profile page', /\/user\/[^/]+$/);
  const onProfile = postCard(page, title);
  await expect(onProfile.getByRole('button', { name: 'Like' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(text(onProfile, '1 notes')).toBeVisible();
  expect(loads.count, 'no full page load until here').toBe(0);

  await page.reload();
  await expect(
    postCard(page, title).getByRole('button', { name: 'Like' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(text(postCard(page, title), '1 notes')).toBeVisible();
});

test('35 a reblog shows at once as a new feed card and after a reload', async ({
  page,
}) => {
  const title = uniqueTitle('Quebec');
  const author = await register(page, 'Quinn');
  await publish(page, title);
  await logOut(page);
  const reader = await register(page, 'Rae');
  await follow(page, author.name);
  await page.goto('/dashboard');
  await expect(postCard(page, title)).toHaveCount(1);
  const loads = countLoads(page);

  await reblog(postCard(page, title).first());
  // The post MFE wrote it; the feed MFE lists the reblog beside the post.
  await expect(postCard(page, title)).toHaveCount(2);
  await expect(
    page
      .getByRole('article')
      .filter({ hasText: `Reblogged by ${reader.name}` }),
  ).toHaveCount(1);
  await expect(text(postCard(page, title).first(), '1 notes')).toBeVisible();
  await goTo(page, 'Profile page', /\/user\/[^/]+$/);
  await expect(postCard(page, title)).toHaveCount(1);
  await expect(
    postCard(page, title).getByText(`Reblogged by ${reader.name}`),
  ).toBeVisible();
  expect(loads.count, 'no full page load until here').toBe(0);

  await page.reload();
  await expect(postCard(page, title)).toHaveCount(1);
  await goTo(page, 'User Dashboard', /\/dashboard$/);
  await expect(postCard(page, title)).toHaveCount(2);
  await expect(
    postCard(page, title).first().getByRole('button', { name: 'Reblog' }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('35 a follow shows at once in the row, in the feed and counts without a full page load and after a reload', async ({
  page,
}) => {
  const title = uniqueTitle('Romeo');
  const author = await register(page, 'Rhea');
  await publish(page, title);
  await logOut(page);
  const reader = await register(page, 'Sam');
  await page.goto('/dashboard');
  await expect(text(page, EMPTY_FEED)).toBeVisible();
  await goTo(page, 'People', /\/people$/);
  const loads = countLoads(page);

  const row = personRow(page, author.name);
  await row.getByRole('button', { name: 'Follow', exact: true }).click();
  await expect(
    row.getByRole('button', { name: 'Unfollow', exact: true }),
  ).toBeVisible();
  // Limit: /people shows no feed, so the feed MFE is checked after in-app
  // navigation (no full page load), not on the same page as the Follow button.
  await goTo(page, 'User Dashboard', /\/dashboard$/);
  await expect(postCard(page, title)).toBeVisible();
  await expect(text(page, EMPTY_FEED)).toHaveCount(0);
  await goTo(page, 'Profile page', new RegExp(`/user/${reader.id}$`));
  await expect(text(page, '1 following')).toBeVisible();
  expect(loads.count, 'no full page load until here').toBe(0);

  await page.reload();
  await expect(text(page, '1 following')).toBeVisible();
  await goTo(page, 'User Dashboard', /\/dashboard$/);
  await expect(postCard(page, title)).toBeVisible();
  await page.goto(`/user/${author.id}`);
  await expect(text(page, '1 followers')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Unfollow', exact: true }),
  ).toBeVisible();
});
