import { URL } from 'node:url';
import { expect, Locator, Page, test } from '@playwright/test';

import {
  AudioPost,
  comment,
  createAudioPost,
  createImagePost,
  createTextPost,
  FilePost,
  FixtureName,
  fixturePath,
  follow,
  like,
  logIn,
  logOut,
  postCard,
  reblog,
  signUp,
  TestUser,
  TextPost,
  uniqueUser,
} from './support';

// Brief items 15-29 (compose, cards, comments, likes, reblogs) and the
// 20-posts capacity test. Selectors are role and accessible name
// (contracts/a11y-names.md), scoped to the post card; real clicks and typing
// only. One browser context per test, so every test starts with empty storage.

const DASHBOARD = /\/dashboard$/;
const EMPTY_FEED = 'Nothing here yet. Follow someone or write a post.';
const TOO_LARGE = 'File is larger than 1 MB';
const BAD_TYPE = 'File type is not accepted';
const MULTI_USER_TIMEOUT_MS = 90000;
const CAPACITY_TIMEOUT_MS = 300000;
const CAPACITY_COUNT = 20;
const LOAD_TIMEOUT_MS = 30000;
const PNG_WIDTH = 8;

interface Account {
  user: TestUser;
  name: string;
  path: string;
}

type ComposeKind = 'text' | 'image' | 'audio';

// Signs a fresh user up and returns the name and the own profile path.
async function register(page: Page, label: string): Promise<Account> {
  const user = uniqueUser(label);
  await signUp(page, user);
  return {
    user,
    name: `${user.firstName} ${user.lastName}`,
    path: new URL(page.url()).pathname,
  };
}

async function signIn(page: Page, account: Account): Promise<void> {
  await logIn(page, account.user);
  await expect(
    page,
    `${account.name} logs in and lands on the own profile`,
  ).toHaveURL(new RegExp(`${account.path}$`));
}

async function openForm(page: Page, kind: ComposeKind): Promise<Locator> {
  await page.goto('/dashboard');
  await page
    .getByRole('region', { name: 'Compose' })
    .getByRole('button', { name: kind[0].toUpperCase() + kind.slice(1) })
    .click();
  await expect(
    page,
    `the ${kind} compose button opens /compose/${kind}`,
  ).toHaveURL(new RegExp(`/compose/${kind}$`));
  const form = page.getByRole('form', { name: `New ${kind} post` });
  await expect(form, `the New ${kind} post form is shown`).toBeVisible();
  return form;
}

async function expectSaved(page: Page, title: string): Promise<void> {
  await expect(
    page,
    `Submit saves "${title}" and returns to /dashboard`,
  ).toHaveURL(DASHBOARD);
  await expect(
    postCard(page, title),
    `the post card "${title}" is shown`,
  ).toBeVisible();
}

async function saveTextPost(page: Page, post: TextPost): Promise<void> {
  await createTextPost(page, post);
  await expectSaved(page, post.title);
}

async function saveImagePost(page: Page, post: FilePost): Promise<void> {
  await createImagePost(page, post);
  await expectSaved(page, post.title);
}

async function saveAudioPost(page: Page, post: AudioPost): Promise<void> {
  await createAudioPost(page, post);
  await expectSaved(page, post.title);
}

async function cardAt(
  page: Page,
  path: string,
  title: string,
): Promise<Locator> {
  await page.goto(path);
  const card = postCard(page, title);
  await expect(card, `the card "${title}" is shown at ${path}`).toBeVisible();
  return card;
}

// A real file chooser: click the file input, then answer the chooser.
async function chooseFile(
  page: Page,
  form: Locator,
  label: string,
  name: FixtureName,
): Promise<void> {
  const chooserPromise = page.waitForEvent('filechooser');
  await form.getByLabel(label).click();
  const chooser = await chooserPromise;
  await chooser.setFiles(fixturePath(name));
}

// The reply box and Submit of one card; no visibility wait, because a second
// or later comment sits behind "More comments".
async function reply(card: Locator, body: string): Promise<void> {
  await card.getByLabel('Write a reply...').fill(body);
  await card.getByRole('button', { name: 'Submit' }).click();
}

// Each comment is a listitem named by its commenter (AN-7).
function commentRow(card: Locator, name: string): Locator {
  return card.getByRole('listitem', { name, exact: true });
}

async function expectNotes(card: Locator, count: number): Promise<void> {
  await expect(
    card.getByText(`${count} notes`, { exact: true }),
    `the card shows "${count} notes"`,
  ).toBeVisible();
}

async function expectPressed(
  button: Locator,
  pressed: boolean,
  what: string,
): Promise<void> {
  await expect(button, what).toHaveAttribute(
    'aria-pressed',
    pressed ? 'true' : 'false',
  );
}

test('15 compose bar Text, Image and Audio open their routes', async ({
  page,
}) => {
  await register(page, 'composer');
  await page.goto('/dashboard');
  const bar = page.getByRole('region', { name: 'Compose' });
  await expect(bar, 'the dashboard shows the Compose bar').toBeVisible();
  for (const kind of ['text', 'image', 'audio'] as const) {
    await page.goto('/dashboard');
    await bar
      .getByRole('button', { name: kind[0].toUpperCase() + kind.slice(1) })
      .click();
    await expect(page, `the ${kind} button opens /compose/${kind}`).toHaveURL(
      new RegExp(`/compose/${kind}$`),
    );
    await expect(
      page.getByRole('form', { name: `New ${kind} post` }),
      `the ${kind} compose form is shown`,
    ).toBeVisible();
  }
});

test('16 text post needs Title, Subject and Body', async ({ page }) => {
  await register(page, 'texter');
  const form = await openForm(page, 'text');
  const submit = form.getByRole('button', { name: 'Submit' });
  for (const label of ['Title', 'Subject', 'Body']) {
    await expect(
      form.getByLabel(label),
      `the text form has a ${label} field`,
    ).toBeVisible();
  }
  await expect(submit, 'Submit is disabled on the empty form').toBeDisabled();
  await form.getByLabel('Title').fill('Required fields title');
  await expect(submit, 'Submit stays disabled with only Title').toBeDisabled();
  await form.getByLabel('Subject').fill('Required fields subject');
  await expect(submit, 'Submit stays disabled without Body').toBeDisabled();
  await form.getByLabel('Body').fill('   ');
  await expect(submit, 'a blank Body does not count').toBeDisabled();
  await form.getByLabel('Body').fill('Required fields body');
  await expect(submit, 'Submit is enabled with all three').toBeEnabled();
  await form.getByLabel('Title').fill('   ');
  await expect(submit, 'a blank Title disables Submit again').toBeDisabled();
  await form.getByLabel('Title').fill('Required fields title');
  await expect(submit, 'Submit is enabled once more').toBeEnabled();
  await form.getByLabel('Subject').fill('');
  await expect(submit, 'an empty Subject disables Submit').toBeDisabled();
  await form.getByLabel('Subject').fill('Required fields subject');
  await expect(submit, 'Submit is enabled with Subject back').toBeEnabled();
});

test('17 image post needs Title, Subject and an image of an accepted type', async ({
  page,
}) => {
  await register(page, 'imager');
  const form = await openForm(page, 'image');
  const submit = form.getByRole('button', { name: 'Submit' });
  const alert = form.getByRole('alert');
  const title = 'Image fields post';
  for (const label of ['Title', 'Subject', 'Image file']) {
    await expect(
      form.getByLabel(label),
      `the image form has a ${label} field`,
    ).toBeVisible();
  }
  await form.getByLabel('Title').fill(title);
  await form.getByLabel('Subject').fill('Image fields subject');
  await expect(submit, 'Submit is disabled without an image').toBeDisabled();
  await form.getByLabel('Image file').setInputFiles(fixturePath('sample.png'));
  await expect(submit, 'a png enables Submit').toBeEnabled();
  await form.getByLabel('Title').fill('');
  await expect(submit, 'an empty Title disables Submit').toBeDisabled();
  await form.getByLabel('Title').fill(title);
  await expect(submit, 'Submit is enabled again').toBeEnabled();
  await form.getByLabel('Subject').fill('');
  await expect(submit, 'an empty Subject disables Submit').toBeDisabled();
  await form.getByLabel('Subject').fill('Image fields subject');
  await expect(submit, 'Submit is enabled with Subject back').toBeEnabled();
  await form.getByLabel('Image file').setInputFiles(fixturePath('sample.mp3'));
  await expect(alert, 'an audio file is refused as an image').toHaveText(
    BAD_TYPE,
  );
  await expect(submit, 'a wrong type keeps Submit disabled').toBeDisabled();
  for (const name of ['sample.jpg', 'sample.gif', 'sample.png'] as const) {
    await form.getByLabel('Image file').setInputFiles(fixturePath(name));
    await expect(alert, `${name} is accepted, no message`).toHaveCount(0);
    await expect(submit, `${name} enables Submit`).toBeEnabled();
  }
  await submit.click();
  await expectSaved(page, title);
  await expect(
    postCard(page, title).getByRole('img', { name: title }),
    'the saved image post shows an image',
  ).toBeVisible();
});

test('18 audio post needs Title, Subject and an audio file; Body is optional', async ({
  page,
}) => {
  await register(page, 'audioer');
  const form = await openForm(page, 'audio');
  const submit = form.getByRole('button', { name: 'Submit' });
  const alert = form.getByRole('alert');
  const title = 'Audio fields post';
  for (const label of ['Title', 'Subject', 'Audio file', 'Body']) {
    await expect(
      form.getByLabel(label),
      `the audio form has a ${label} field`,
    ).toBeVisible();
  }
  await form.getByLabel('Title').fill(title);
  await form.getByLabel('Subject').fill('Audio fields subject');
  await expect(submit, 'Submit is disabled without audio').toBeDisabled();
  await form.getByLabel('Audio file').setInputFiles(fixturePath('sample.png'));
  await expect(alert, 'an image is refused as audio').toHaveText(BAD_TYPE);
  await expect(submit, 'a wrong type keeps Submit disabled').toBeDisabled();
  for (const name of ['sample.mp3', 'sample.wav', 'sample.ogg'] as const) {
    await form.getByLabel('Audio file').setInputFiles(fixturePath(name));
    await expect(alert, `${name} is accepted, no message`).toHaveCount(0);
    await expect(
      submit,
      `${name} enables Submit with the Body left empty`,
    ).toBeEnabled();
  }
  await form.getByLabel('Title').fill('');
  await expect(submit, 'an empty Title disables Submit').toBeDisabled();
  await form.getByLabel('Title').fill(title);
  await expect(submit, 'Submit is enabled with Title back').toBeEnabled();
  await form.getByLabel('Subject').fill('');
  await expect(submit, 'an empty Subject disables Submit').toBeDisabled();
  await form.getByLabel('Subject').fill('Audio fields subject');
  await expect(submit, 'Submit is enabled with Subject back').toBeEnabled();
  await form.getByLabel('Title').fill('');
  await form.getByLabel('Subject').fill('');
  await expect(
    submit,
    'an empty Title and Subject keep Submit disabled',
  ).toBeDisabled();
  await form.getByLabel('Title').fill(title);
  await form.getByLabel('Subject').fill('Audio fields subject');
  await expect(submit, 'Submit is enabled with both back').toBeEnabled();
  await submit.click();
  await expectSaved(page, title);
  await expect(
    postCard(page, title).locator('audio[controls]'),
    'the saved audio post shows an audio player with controls',
  ).toHaveCount(1);
  await saveAudioPost(page, {
    title: 'Audio with body post',
    subject: 'Audio body subject',
    file: 'sample.mp3',
    body: 'Audio body text',
  });
  await expect(
    postCard(page, 'Audio with body post').getByText('Audio body text'),
    'an optional Body is shown when given',
  ).toBeVisible();
});

test('19 Submit stays disabled until valid and files over 1 MB are refused', async ({
  page,
}) => {
  test.setTimeout(MULTI_USER_TIMEOUT_MS);
  await register(page, 'limiter');
  const form = await openForm(page, 'image');
  const submit = form.getByRole('button', { name: 'Submit' });
  const alert = form.getByRole('alert');
  await expect(submit, 'Submit is disabled on the empty form').toBeDisabled();
  await form.getByLabel('Title').fill('Limit image post');
  await form.getByLabel('Subject').fill('Limit subject');
  await expect(submit, 'Submit waits for the file').toBeDisabled();

  await chooseFile(page, form, 'Image file', 'over-1mb.png');
  await expect(alert, 'a file over 1 MB is refused with a message').toHaveText(
    TOO_LARGE,
  );
  await expect(submit, 'a refused file keeps Submit disabled').toBeDisabled();

  await chooseFile(page, form, 'Image file', 'image-1048577.png');
  await expect(alert, '1048577 bytes is refused').toHaveText(TOO_LARGE);
  await expect(submit, '1048577 bytes keeps Submit disabled').toBeDisabled();

  await chooseFile(page, form, 'Image file', 'image-1048576.png');
  await expect(alert, '1048576 bytes is accepted, no message').toHaveCount(0);
  await expect(submit, '1048576 bytes enables Submit').toBeEnabled();

  await chooseFile(page, form, 'Image file', 'image-1048577.png');
  await expect(alert, 'refused again after an accepted file').toHaveText(
    TOO_LARGE,
  );
  await expect(submit, 'Submit is disabled again').toBeDisabled();

  await chooseFile(page, form, 'Image file', 'sample.png');
  await expect(alert, 'a small file clears the message').toHaveCount(0);
  await expect(submit, 'a small file enables Submit').toBeEnabled();

  const audioForm = await openForm(page, 'audio');
  const audioSubmit = audioForm.getByRole('button', { name: 'Submit' });
  const audioTitle = 'Limit audio post';
  await audioForm.getByLabel('Title').fill(audioTitle);
  await audioForm.getByLabel('Subject').fill('Limit audio subject');
  await chooseFile(page, audioForm, 'Audio file', 'audio-1048577.wav');
  await expect(
    audioForm.getByRole('alert'),
    'an audio file of 1048577 bytes is refused',
  ).toHaveText(TOO_LARGE);
  await expect(
    audioSubmit,
    'a refused audio file keeps Submit disabled',
  ).toBeDisabled();
  await chooseFile(page, audioForm, 'Audio file', 'audio-1048576.wav');
  await expect(
    audioForm.getByRole('alert'),
    'an audio file of 1048576 bytes is accepted',
  ).toHaveCount(0);
  await expect(audioSubmit, 'Submit is enabled at the limit').toBeEnabled();
  await audioSubmit.click();
  await expectSaved(page, audioTitle);
  await expect(
    page.getByRole('article'),
    'only the accepted file made a post; the refused ones saved nothing',
  ).toHaveCount(1);
});

test('20 Submit saves the post and shows it first; Cancel saves nothing', async ({
  page,
}) => {
  await register(page, 'saver');
  await page.goto('/dashboard');
  await expect(
    page.getByText(EMPTY_FEED),
    'a new user starts with the empty feed message',
  ).toBeVisible();

  await saveTextPost(page, {
    title: 'First saved post',
    subject: 'First subject',
    body: 'First body',
  });
  await saveTextPost(page, {
    title: 'Second saved post',
    subject: 'Second subject',
    body: 'Second body',
  });
  await expect(
    page.getByRole('article').first().getByRole('heading', { level: 2 }),
    'the newest post shows first on the dashboard',
  ).toHaveText('Second saved post');
  await expect(
    page.getByRole('article'),
    'both saved posts are shown',
  ).toHaveCount(2);

  const form = await openForm(page, 'text');
  await form.getByLabel('Title').fill('Cancelled post');
  await form.getByLabel('Subject').fill('Cancelled subject');
  await form.getByLabel('Body').fill('Cancelled body');
  await form.getByRole('button', { name: 'Cancel' }).click();
  await expect(page, 'Cancel returns to /dashboard').toHaveURL(DASHBOARD);
  await expect(
    postCard(page, 'Cancelled post'),
    'Cancel saves no post',
  ).toHaveCount(0);
  await expect(
    page.getByRole('article'),
    'the post count is unchanged after Cancel',
  ).toHaveCount(2);
  await page.reload();
  await expect(
    page.getByRole('article'),
    'the post count is still two after a reload',
  ).toHaveCount(2);
});

test('20 capacity: twenty posts with 1 MB files are saved and shown', async ({
  page,
}) => {
  test.setTimeout(CAPACITY_TIMEOUT_MS);
  await register(page, 'archivist');
  const titles: string[] = [];
  for (let n = 1; n <= CAPACITY_COUNT; n += 1) {
    titles.push(`Capacity post ${100 + n}`);
  }
  for (const title of titles) {
    await createImagePost(page, {
      title,
      subject: 'One megabyte image',
      file: 'image-1048576.png',
    });
    await expect(page, `"${title}" saved, back on /dashboard`).toHaveURL(
      DASHBOARD,
    );
  }
  const newestFirst = titles.slice().reverse();
  const headings = page.getByRole('article').getByRole('heading', { level: 2 });
  await expect(
    page.getByRole('article'),
    'all twenty posts are shown',
  ).toHaveCount(CAPACITY_COUNT, { timeout: LOAD_TIMEOUT_MS });
  await expect(headings, 'the posts show newest first').toHaveText(newestFirst);
  await page.reload();
  await expect(
    page.getByRole('article'),
    'all twenty posts are still shown after a reload',
  ).toHaveCount(CAPACITY_COUNT, { timeout: LOAD_TIMEOUT_MS });
  await expect(
    page.getByRole('article').getByRole('img'),
    'every post still carries its 1 MB image',
  ).toHaveCount(CAPACITY_COUNT, { timeout: LOAD_TIMEOUT_MS });
  await expect(
    postCard(page, titles[0]).getByRole('img'),
    'the oldest post image still decodes',
  ).toHaveJSProperty('naturalWidth', PNG_WIDTH);
});

test('21 post card shows title, subject, source, body, media, notes and actions', async ({
  page,
}) => {
  test.setTimeout(MULTI_USER_TIMEOUT_MS);
  const ann = await register(page, 'ann');

  await saveTextPost(page, {
    title: 'Card text post',
    subject: 'Card text subject',
    body: 'Card text body',
  });
  const text = postCard(page, 'Card text post');
  await expect(
    text.getByRole('heading', { level: 3, name: 'Card text subject' }),
    'the card shows the subject',
  ).toBeVisible();
  await expect(
    text.getByText(`Source ${ann.name}`, { exact: true }),
    'the card shows "Source <first last>"',
  ).toBeVisible();
  await expect(
    text.getByText('Card text body', { exact: true }),
    'the card shows the body',
  ).toBeVisible();
  await expectNotes(text, 0);
  await expectPressed(
    text.getByRole('button', { name: 'Like' }),
    false,
    'Like starts not pressed',
  );
  await expect(
    text.getByRole('button', { name: 'Delete post' }),
    'the author sees Delete post',
  ).toBeVisible();
  await expect(
    text.getByRole('button', { name: 'Reblog' }),
    'a post of your own has no Reblog',
  ).toHaveCount(0);
  await expect(
    text.getByLabel('Write a reply...'),
    'the card has the reply box',
  ).toBeVisible();

  await saveImagePost(page, {
    title: 'Card image post',
    subject: 'Card image subject',
    file: 'sample.png',
  });
  await expect(
    postCard(page, 'Card image post').getByRole('img', {
      name: 'Card image post',
    }),
    'an image post shows an img that decodes',
  ).toHaveJSProperty('naturalWidth', PNG_WIDTH);

  await saveAudioPost(page, {
    title: 'Card audio post',
    subject: 'Card audio subject',
    file: 'sample.wav',
  });
  await expect(
    postCard(page, 'Card audio post').locator('audio[controls]'),
    'an audio post shows an audio element with controls',
  ).toHaveCount(1);

  await logOut(page);
  await register(page, 'bob');
  const other = await cardAt(page, ann.path, 'Card text post');
  await expect(
    other.getByRole('button', { name: 'Reblog' }),
    'another user sees Reblog on the post',
  ).toBeVisible();
  await expect(
    other.getByRole('button', { name: 'Like' }),
    'another user sees Like on the post',
  ).toBeVisible();
});

test('22 Delete post is for the author only and removes the post everywhere', async ({
  page,
}) => {
  test.setTimeout(MULTI_USER_TIMEOUT_MS);
  const ann = await register(page, 'ann');
  const title = 'Doomed post';
  await saveTextPost(page, {
    title,
    subject: 'Doomed subject',
    body: 'Doomed body',
  });
  let card = postCard(page, title);
  await comment(card, 'Ann doomed comment');
  await like(card);
  await saveTextPost(page, {
    title: 'Ann kept post',
    subject: 'Ann kept subject',
    body: 'Ann kept body',
  });
  await logOut(page);

  const bob = await register(page, 'bob');
  card = await cardAt(page, ann.path, title);
  await expect(
    card.getByRole('button', { name: 'Delete post' }),
    'a user who is not the author sees no Delete post',
  ).toHaveCount(0);
  await reply(card, 'Bob doomed comment');
  await expect(
    card.getByRole('button', { name: 'More comments' }),
    'Bob comment is stored behind More comments',
  ).toBeVisible();
  await like(card);
  await reblog(card);
  await saveTextPost(page, {
    title: 'Bob kept post',
    subject: 'Bob kept subject',
    body: 'Bob kept body',
  });
  await logOut(page);

  await signIn(page, ann);
  await page.goto('/dashboard');
  card = postCard(page, title);
  await expect(card, 'the author sees the post').toBeVisible();
  await card.getByRole('button', { name: 'Delete post' }).click();
  await expect(card, 'Delete post removes the card').toHaveCount(0);
  await page.goto(ann.path);
  await expect(
    page.getByRole('heading', { level: 1, name: ann.name }),
    'the author profile loads',
  ).toBeVisible();
  await expect(
    postCard(page, 'Ann kept post'),
    'the author profile list is loaded: the kept post is shown',
  ).toBeVisible();
  await expect(
    postCard(page, title),
    'the deleted post is gone from the author profile',
  ).toHaveCount(0);
  await logOut(page);

  await signIn(page, bob);
  await page.goto(bob.path);
  await expect(
    page.getByRole('heading', { level: 1, name: bob.name }),
    'the reblogger profile loads',
  ).toBeVisible();
  await expect(
    postCard(page, 'Bob kept post'),
    'the reblogger profile list is loaded: the kept post is shown',
  ).toBeVisible();
  await expect(
    postCard(page, title),
    'the deleted post is gone from the reblogger profile',
  ).toHaveCount(0);
  await page.goto('/dashboard');
  await expect(
    postCard(page, 'Bob kept post'),
    'the reblogger feed is loaded: the kept post is shown',
  ).toBeVisible();
  await expect(
    postCard(page, title),
    'the deleted post is gone from the reblogger feed',
  ).toHaveCount(0);
});

test('23 each card has a reply box and Submit; an empty reply is not sent', async ({
  page,
}) => {
  await register(page, 'replier');
  const title = 'Reply box post';
  await saveTextPost(page, {
    title,
    subject: 'Reply subject',
    body: 'Reply body',
  });
  const card = postCard(page, title);
  await expect(
    card.getByLabel('Write a reply...'),
    'the card has a "Write a reply..." box',
  ).toBeVisible();
  await expect(
    card.getByRole('button', { name: 'Submit' }),
    'the card has Submit',
  ).toBeVisible();
  await card.getByRole('button', { name: 'Submit' }).click();
  await card.getByLabel('Write a reply...').fill('   ');
  await card.getByRole('button', { name: 'Submit' }).click();
  await reply(card, 'A real reply');
  await expect(
    card.getByRole('listitem'),
    'only the real reply was sent; empty and blank replies were not',
  ).toHaveCount(1);
  await expect(
    card.getByRole('listitem'),
    'the one comment is the real reply',
  ).toContainText('A real reply');
});

test('24 a new comment appears on the card with the commenter name', async ({
  page,
}) => {
  test.setTimeout(MULTI_USER_TIMEOUT_MS);
  const ann = await register(page, 'ann');
  const title = 'Comment name post';
  await saveTextPost(page, {
    title,
    subject: 'Comment name subject',
    body: 'Comment name body',
  });
  let card = postCard(page, title);
  await comment(card, 'Ann says hello');
  await expect(
    commentRow(card, ann.name),
    'the comment shows the commenter name',
  ).toContainText(ann.name);
  await expect(
    commentRow(card, ann.name),
    'the comment shows its text',
  ).toContainText('Ann says hello');
  await logOut(page);

  const bob = await register(page, 'bob');
  card = await cardAt(page, ann.path, title);
  await reply(card, 'Bob says hi');
  await card.getByRole('button', { name: 'More comments' }).click();
  const row = commentRow(card, bob.name);
  await expect(row, 'the new comment is listed under Bob name').toBeVisible();
  await expect(row, 'the comment shows its text').toContainText('Bob says hi');
  await expect(row, 'the comment shows the commenter name').toContainText(
    bob.name,
  );
});

test('25 the card shows the oldest comment; More comments lists the rest oldest first', async ({
  page,
}) => {
  test.setTimeout(MULTI_USER_TIMEOUT_MS);
  await register(page, 'ann');
  const title = 'Many comments post';
  await saveTextPost(page, {
    title,
    subject: 'Many comments subject',
    body: 'Many comments body',
  });
  const card = postCard(page, title);
  const more = card.getByRole('button', { name: 'More comments' });
  await comment(card, 'Comment alpha');
  await expect(more, 'one comment needs no More comments').toHaveCount(0);
  await reply(card, 'Comment bravo');
  await expect(more, 'a second comment adds More comments').toBeVisible();
  await reply(card, 'Comment charlie');
  await more.click();
  await expect(
    card.getByText('Comment charlie'),
    'the third comment is stored',
  ).toBeVisible();

  await page.reload();
  const fresh = postCard(page, title);
  const freshMore = fresh.getByRole('button', { name: 'More comments' });
  await expect(
    fresh.getByText('Comment alpha'),
    'the oldest comment is shown',
  ).toBeVisible();
  await expect(freshMore, 'More comments is closed by default').toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await expect(
    fresh.getByText('Comment bravo'),
    'the other comments are hidden while closed',
  ).toHaveCount(0);
  await expect(
    fresh.getByText('Comment charlie'),
    'the third comment is hidden while closed',
  ).toHaveCount(0);
  await freshMore.click();
  await expect(freshMore, 'a click opens More comments').toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(
    fresh.getByRole('listitem'),
    'the comments are listed oldest first',
  ).toContainText(['Comment alpha', 'Comment bravo', 'Comment charlie']);
  await freshMore.click();
  await expect(
    fresh.getByText('Comment bravo'),
    'a second click closes the list again',
  ).toHaveCount(0);
});

test('26 Delete comment shows for the comment author and the post author and removes only that comment', async ({
  page,
}) => {
  test.setTimeout(MULTI_USER_TIMEOUT_MS);
  const ann = await register(page, 'ann');
  const title = 'Moderated post';
  await saveTextPost(page, {
    title,
    subject: 'Moderated subject',
    body: 'Moderated body',
  });
  let card = postCard(page, title);
  await comment(card, 'Ann first comment');
  await logOut(page);

  const bob = await register(page, 'bob');
  card = await cardAt(page, ann.path, title);
  await expect(
    commentRow(card, ann.name),
    'the comments remote shows the comment of Ann',
  ).toBeVisible();
  await expect(
    commentRow(card, ann.name).getByRole('button', {
      name: 'Delete comment',
    }),
    'a user who wrote neither the comment nor the post sees no Delete comment',
  ).toHaveCount(0);
  await reply(card, 'Bob first comment');
  await card.getByRole('button', { name: 'More comments' }).click();
  const bobRow = commentRow(card, bob.name);
  await expect(bobRow, 'Bob comment is listed').toBeVisible();
  await bobRow.getByRole('button', { name: 'Delete comment' }).click();
  await expect(
    bobRow,
    'the comment author deletes the own comment',
  ).toHaveCount(0);
  await expect(
    commentRow(card, ann.name),
    'the other comment stays',
  ).toBeVisible();
  await expect(card, 'the post stays').toBeVisible();
  await reply(card, 'Bob second comment');
  await expect(
    card.getByRole('button', { name: 'More comments' }),
    'Bob second comment is stored',
  ).toBeVisible();
  await logOut(page);

  await signIn(page, ann);
  await page.goto('/dashboard');
  card = postCard(page, title);
  await expect(
    commentRow(card, ann.name).getByRole('button', {
      name: 'Delete comment',
    }),
    'the post author sees Delete comment on the own comment',
  ).toBeVisible();
  await card.getByRole('button', { name: 'More comments' }).click();
  const bobRowAgain = commentRow(card, bob.name);
  await expect(
    bobRowAgain.getByRole('button', { name: 'Delete comment' }),
    'the post author sees Delete comment on another user comment',
  ).toBeVisible();
  await bobRowAgain.getByRole('button', { name: 'Delete comment' }).click();
  await expect(
    bobRowAgain,
    'the post author deletes the comment of another user',
  ).toHaveCount(0);
  await expect(
    commentRow(card, ann.name),
    'only the chosen comment was removed',
  ).toBeVisible();
  await page.reload();
  const reloaded = postCard(page, title);
  await expect(
    commentRow(reloaded, ann.name),
    'the remaining comment survives a reload',
  ).toBeVisible();
  await expect(
    reloaded.getByText('Bob second comment'),
    'the deleted comment stays deleted after a reload',
  ).toHaveCount(0);
  await expect(
    reloaded.getByRole('button', { name: 'More comments' }),
    'no other comment is left',
  ).toHaveCount(0);
});

test('27 Like toggles; the pressed state and notes persist across reload and logout', async ({
  page,
}) => {
  test.setTimeout(MULTI_USER_TIMEOUT_MS);
  const ann = await register(page, 'ann');
  const title = 'Liked post';
  await saveTextPost(page, {
    title,
    subject: 'Liked subject',
    body: 'Liked body',
  });
  let card = postCard(page, title);
  const likeButton = (target: Locator) =>
    target.getByRole('button', { name: 'Like' });
  await expectPressed(likeButton(card), false, 'Like starts not pressed');
  await expectNotes(card, 0);
  await like(card);
  await expectNotes(card, 1);
  await likeButton(card).click();
  await expectPressed(likeButton(card), false, 'a second click unlikes');
  await expectNotes(card, 0);
  await like(card);
  await expectNotes(card, 1);

  await page.reload();
  card = postCard(page, title);
  await expectPressed(
    likeButton(card),
    true,
    'the pressed state survives a reload',
  );
  await expectNotes(card, 1);

  await logOut(page);
  await signIn(page, ann);
  await page.goto('/dashboard');
  card = postCard(page, title);
  await expectPressed(
    likeButton(card),
    true,
    'the pressed state survives logout and login',
  );
  await expectNotes(card, 1);
  await logOut(page);

  await register(page, 'bob');
  card = await cardAt(page, ann.path, title);
  await expectPressed(
    likeButton(card),
    false,
    'another user does not see the like of Ann as their own',
  );
  await expectNotes(card, 1);
  await like(card);
  await expectNotes(card, 2);
});

test('28 Reblog shows on other users posts only, toggles and marks profile and follower feeds', async ({
  page,
}) => {
  test.setTimeout(MULTI_USER_TIMEOUT_MS);
  const ann = await register(page, 'ann');
  const title = 'Reblogged post';
  await saveTextPost(page, {
    title,
    subject: 'Reblogged subject',
    body: 'Reblogged body',
  });
  let card = postCard(page, title);
  await expect(
    card.getByRole('button', { name: 'Reblog' }),
    'the author has no Reblog on the own post',
  ).toHaveCount(0);
  await logOut(page);

  const bob = await register(page, 'bob');
  card = await cardAt(page, ann.path, title);
  const reblogButton = (target: Locator) =>
    target.getByRole('button', { name: 'Reblog' });
  await expectPressed(reblogButton(card), false, 'Reblog starts not pressed');
  await reblog(card);
  await expectNotes(card, 1);
  await reblogButton(card).click();
  await expectPressed(reblogButton(card), false, 'a second click unreblogs');
  await expectNotes(card, 0);
  await reblog(card);
  await expectNotes(card, 1);

  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Profile page' })
    .click();
  await expect(page, 'Profile page opens the own profile').toHaveURL(
    new RegExp(`${bob.path}$`),
  );
  const onProfile = postCard(page, title);
  await expect(
    onProfile.getByText(`Reblogged by ${bob.name}`, { exact: true }),
    'the reblogger profile shows the Reblogged by marker',
  ).toBeVisible();
  await expect(
    onProfile.getByText(`Source ${ann.name}`, { exact: true }),
    'the reblog is still credited to the original author',
  ).toBeVisible();
  await page.reload();
  await expect(
    postCard(page, title).getByText(`Reblogged by ${bob.name}`, {
      exact: true,
    }),
    'the marker survives a reload',
  ).toBeVisible();
  await logOut(page);

  await register(page, 'cy');
  await follow(page, bob.name);
  await page.goto('/dashboard');
  await expect(
    page.getByRole('article'),
    'the follower feed holds the one reblogged post',
  ).toHaveCount(1);
  const inFeed = postCard(page, title);
  await expect(
    inFeed.getByText(`Reblogged by ${bob.name}`, { exact: true }),
    'the follower feed marks the post Reblogged by the reblogger',
  ).toBeVisible();
  await expect(
    inFeed.getByText(`Source ${ann.name}`, { exact: true }),
    'the follower feed credits the original author',
  ).toBeVisible();
});

test('29 notes count equals likes plus reblogs and updates at once', async ({
  page,
}) => {
  test.setTimeout(MULTI_USER_TIMEOUT_MS);
  const ann = await register(page, 'ann');
  const title = 'Notes post';
  await saveTextPost(page, {
    title,
    subject: 'Notes subject',
    body: 'Notes body',
  });
  let card = postCard(page, title);
  await expectNotes(card, 0);
  await like(card);
  await expectNotes(card, 1);
  await logOut(page);

  await register(page, 'bob');
  card = await cardAt(page, ann.path, title);
  await expectNotes(card, 1);
  await like(card);
  await expectNotes(card, 2);
  await reblog(card);
  await expectNotes(card, 3);
  await card.getByRole('button', { name: 'Like' }).click();
  await expectNotes(card, 2);
  await card.getByRole('button', { name: 'Reblog' }).click();
  await expectNotes(card, 1);
  await expect(
    card.getByRole('button', { name: 'Reblog' }),
    'Reblog is no longer pressed',
  ).toHaveAttribute('aria-pressed', 'false');
});
