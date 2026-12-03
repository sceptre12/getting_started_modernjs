import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { callShared } from './helpers/shared';

// Behaviours 23-29 (comments, likes, reblogs, notes) against mfe_engage: the standalone host with stubs
// (E2E_BASE_URL = the engage serve) and, unchanged, the composed build (E2E_BASE_URL = the shell, post page).
//
// Setup only, named here as the brief requires: page-context calls to `@funglr/shared` repository functions
// through `callShared` (createUser, createPost, listUsers, listPostsByAuthor, setSession, clearSession).
// `setSession` is the login setup and `clearSession()` is the logout setup (the Log Out click itself is owned by
// u18). `listComments` is read-only polling to learn that a write reached storage.
// Before the first callShared, `prewarmShareScope` awaits `instance.loadShare('react')` and `('react-dom')` on the
// first `__FEDERATION__.__INSTANCES__` entry in page context (setup), so callShared's synchronous get of
// `@funglr/shared` does not raise RUNTIME-006 in a standalone host.
// Thread mode: the standalone host mounts the thread collapsed (`expanded={false}`, the card on a feed or profile:
// oldest comment first, the rest behind "More comments", behaviour 25). The composed build opens /post/<id>, the post
// page, which mounts it expanded (behaviour 34): every comment, oldest first, no "More comments" button. Tests 25 and 26
// branch on `standalone` for that reason.
// Every action under test (typing a reply, Submit, More comments, Delete comment, Like, Reblog, reload) is a real Playwright action.

type Person = { id: string; name: string };
type Fixture = {
  postId: string;
  url: string;
  author: Person;
  standalone: boolean;
};

const THREAD = '[data-remote="mfe_engage/CommentThread"]';
const LIKE = '[data-remote="mfe_engage/LikeButton"]';
const HOME = '[data-remote="mfe_entry/Home"]';
const NOTES = '[data-remote="mfe_engage/NotesCount"]';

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

async function loginAs(page: Page, person: Person): Promise<void> {
  await callShared(page, 'setSession', person.id);
}

async function logout(page: Page): Promise<void> {
  await callShared(page, 'clearSession');
}

/** Loads the page that shows the engage modules for one post, logged in as the post author. */
async function openPost(page: Page): Promise<Fixture> {
  await page.goto('/');
  await page.locator(`${LIKE}, ${HOME}`).first().waitFor();
  await prewarmShareScope(page);
  const standalone = (await page.locator(LIKE).count()) > 0;
  let postId: string;
  let author: Person;
  let url = '/';
  if (standalone) {
    const users = await callShared<
      Array<{ id: string; email: string; firstName: string; lastName: string }>
    >(page, 'listUsers');
    const seeded = users.find(user => user.email === 'seed.author@funglr.test');
    if (!seeded) {
      throw new Error('the standalone host seeded no author');
    }
    const posts = await callShared<Array<{ id: string }>>(
      page,
      'listPostsByAuthor',
      seeded.id,
    );
    postId = posts[0].id;
    author = { id: seeded.id, name: `${seeded.firstName} ${seeded.lastName}` };
  } else {
    author = await newUser(page, 'Pat');
    const post = await callShared<{ id: string }>(page, 'createPost', {
      kind: 'text',
      authorId: author.id,
      title: 'Engage post',
      subject: 'Engage',
      body: 'A post to like, reblog and comment on.',
    });
    postId = post.id;
    url = `/post/${postId}`;
  }
  await loginAs(page, author);
  await showPost(page, url);
  return { postId, url, author, standalone };
}

async function showPost(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await expect(page.locator(THREAD)).toBeVisible();
}

async function storedComments(page: Page, postId: string): Promise<number> {
  const comments = await callShared<unknown[]>(page, 'listComments', postId);
  return comments.length;
}

/** Types a reply, presses Submit and waits until the comment reached storage. */
async function reply(
  page: Page,
  postId: string,
  text: string,
  expectedStored: number,
): Promise<void> {
  const thread = page.locator(THREAD);
  await thread.getByLabel('Write a reply...').fill(text);
  await thread.getByRole('button', { name: 'Submit' }).click();
  await expect.poll(() => storedComments(page, postId)).toBe(expectedStored);
}

function notes(page: Page): Locator {
  return page.locator(NOTES).first();
}

test('23 an empty reply cannot be sent, a typed reply can', async ({
  page,
}) => {
  const { postId } = await openPost(page);
  const thread = page.locator(THREAD);
  await expect(thread.getByLabel('Write a reply...')).toBeVisible();
  await thread.getByRole('button', { name: 'Submit' }).click();
  await expect(thread.getByRole('listitem')).toHaveCount(0);
  await reply(page, postId, 'first real reply', 1);
  await expect(thread.getByRole('listitem')).toHaveCount(1);
  await expect(thread.getByRole('listitem')).toContainText('first real reply');
});

test('24 a new comment appears on the card with the commenter name', async ({
  page,
}) => {
  const { postId, url } = await openPost(page);
  const commenter = await newUser(page, 'Casey');
  await loginAs(page, commenter);
  await showPost(page, url);
  await reply(page, postId, 'hello from casey', 1);
  const item = page.locator(THREAD).getByRole('listitem');
  await expect(item).toHaveCount(1);
  await expect(item).toContainText(commenter.name);
  await expect(item).toContainText('hello from casey');
});

test('25 the oldest comment shows and More comments reveals the rest oldest first', async ({
  page,
}) => {
  const { postId, standalone } = await openPost(page);
  const thread = page.locator(THREAD);
  const items = thread.getByRole('listitem');
  await reply(page, postId, 'comment one', 1);
  await reply(page, postId, 'comment two', 2);
  await reply(page, postId, 'comment three', 3);
  if (standalone) {
    await expect(items).toHaveCount(1);
    await expect(items.first()).toContainText('comment one');
    await expect(thread.getByText('comment two')).toHaveCount(0);
    await thread.getByRole('button', { name: 'More comments' }).click();
  } else {
    await expect(
      thread.getByRole('button', { name: 'More comments' }),
    ).toHaveCount(0);
  }
  await expect(items).toHaveCount(3);
  await expect(items).toContainText([
    'comment one',
    'comment two',
    'comment three',
  ]);
});

test('26 the comment author deletes their own comment and only that comment', async ({
  page,
}) => {
  const { postId, url, standalone } = await openPost(page);
  const commenter = await newUser(page, 'Dana');
  await loginAs(page, commenter);
  await showPost(page, url);
  const thread = page.locator(THREAD);
  await reply(page, postId, 'keep this one', 1);
  await reply(page, postId, 'remove this one', 2);
  if (standalone) {
    await thread.getByRole('button', { name: 'More comments' }).click();
  }
  await expect(thread.getByRole('listitem')).toHaveCount(2);
  await thread
    .getByRole('listitem')
    .filter({ hasText: 'remove this one' })
    .getByRole('button', { name: 'Delete comment' })
    .click();
  await expect(thread.getByRole('listitem')).toHaveCount(1);
  await expect(thread.getByRole('listitem')).toContainText('keep this one');
  await expect(thread.getByText('remove this one')).toHaveCount(0);
});

test('26 the post author deletes a comment written by someone else', async ({
  page,
}) => {
  const { postId, url, author } = await openPost(page);
  const commenter = await newUser(page, 'Eli');
  await loginAs(page, commenter);
  await showPost(page, url);
  const thread = page.locator(THREAD);
  await reply(page, postId, 'comment by eli', 1);
  await expect(thread.getByRole('listitem')).toHaveCount(1);
  await logout(page);
  await loginAs(page, author);
  await showPost(page, url);
  const item = thread
    .getByRole('listitem')
    .filter({ hasText: 'comment by eli' });
  await item.getByRole('button', { name: 'Delete comment' }).click();
  await expect(thread.getByRole('listitem')).toHaveCount(0);
});

test('26 a user who wrote neither the comment nor the post gets no Delete comment', async ({
  page,
}) => {
  const { postId, url } = await openPost(page);
  const commenter = await newUser(page, 'Fay');
  const stranger = await newUser(page, 'Gus');
  await loginAs(page, commenter);
  await showPost(page, url);
  const thread = page.locator(THREAD);
  await reply(page, postId, 'comment by fay', 1);
  await expect(
    thread.getByRole('button', { name: 'Delete comment' }),
  ).toBeVisible();
  await logout(page);
  await loginAs(page, stranger);
  await showPost(page, url);
  await expect(thread.getByRole('listitem')).toContainText('comment by fay');
  await expect(
    thread.getByRole('button', { name: 'Delete comment' }),
  ).toHaveCount(0);
});

test('27 Like toggles and its pressed state and notes persist across reload and logout', async ({
  page,
}) => {
  const { url } = await openPost(page);
  const fan = await newUser(page, 'Hal');
  const other = await newUser(page, 'Ida');
  await loginAs(page, fan);
  await showPost(page, url);
  const like = page.getByRole('button', { name: 'Like' });
  await expect(like).toHaveAttribute('aria-pressed', 'false');
  await expect(notes(page)).toHaveText('0 notes');
  await like.click();
  await expect(like).toHaveAttribute('aria-pressed', 'true');
  await expect(notes(page)).toHaveText('1 notes');
  await page.reload();
  await expect(page.locator(THREAD)).toBeVisible();
  await expect(like).toHaveAttribute('aria-pressed', 'true');
  await expect(notes(page)).toHaveText('1 notes');
  await logout(page);
  await loginAs(page, other);
  await showPost(page, url);
  await expect(like).toHaveAttribute('aria-pressed', 'false');
  await expect(notes(page)).toHaveText('1 notes');
  await logout(page);
  await loginAs(page, fan);
  await showPost(page, url);
  await expect(like).toHaveAttribute('aria-pressed', 'true');
  await expect(notes(page)).toHaveText('1 notes');
  await like.click();
  await expect(like).toHaveAttribute('aria-pressed', 'false');
  await expect(notes(page)).toHaveText('0 notes');
});

test('28 Reblog is missing on your own post and toggles on another user post', async ({
  page,
}) => {
  const { url, author } = await openPost(page);
  const fan = await newUser(page, 'Jo');
  const reblog = page.getByRole('button', { name: 'Reblog' });
  await loginAs(page, fan);
  await showPost(page, url);
  await expect(reblog).toHaveAttribute('aria-pressed', 'false');
  await reblog.click();
  await expect(reblog).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator(THREAD)).toBeVisible();
  await expect(reblog).toHaveAttribute('aria-pressed', 'true');
  await logout(page);
  await loginAs(page, fan);
  await showPost(page, url);
  await expect(reblog).toHaveAttribute('aria-pressed', 'true');
  await reblog.click();
  await expect(reblog).toHaveAttribute('aria-pressed', 'false');
  await logout(page);
  await loginAs(page, author);
  await showPost(page, url);
  await expect(page.getByRole('button', { name: 'Like' })).toBeEnabled();
  await expect(reblog).toHaveCount(0);
});

test('29 the notes count rises by 2 at once after Like and Reblog and falls when toggled off', async ({
  page,
}) => {
  const { url } = await openPost(page);
  const fan = await newUser(page, 'Kit');
  await loginAs(page, fan);
  await showPost(page, url);
  await expect(notes(page)).toHaveText('0 notes');
  await page.getByRole('button', { name: 'Like' }).click();
  await expect(notes(page)).toHaveText('1 notes');
  await page.getByRole('button', { name: 'Reblog' }).click();
  await expect(notes(page)).toHaveText('2 notes');
  await page.getByRole('button', { name: 'Like' }).click();
  await expect(notes(page)).toHaveText('1 notes');
  await page.getByRole('button', { name: 'Reblog' }).click();
  await expect(notes(page)).toHaveText('0 notes');
});
