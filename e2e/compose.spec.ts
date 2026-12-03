// Behaviours owned by mfe-compose: 15-20, plus the compose part of 7.
// Only the welcome MFE (signup) and this MFE are merged when these run, so
// nothing here asserts on content of the dashboard or the profile: after a
// Submit or a Cancel the test checks the URL, and reads (never writes) the
// browser's IndexedDB to see what was saved.
import { expect, test, type Page } from '@playwright/test';
import {
  gifFile,
  jpgFile,
  mp3File,
  newUser,
  oggFile,
  oversizeAudio,
  oversizeImage,
  maxImage,
  pngFile,
  signUp,
  wavFile,
  type UploadFile,
} from './support';

const TOO_BIG = 'File is larger than 1 MB.';
const dashboardUrl = /\/dashboard$/;

async function signedUp(page: Page, testInfo: Parameters<typeof newUser>[0]) {
  await signUp(page, newUser(testInfo));
}

async function open(page: Page, kind: 'text' | 'image' | 'audio') {
  await page.goto(`/compose/${kind}`);
  await expect(page).toHaveURL(new RegExp(`/compose/${kind}$`));
  await expect(page.getByLabel('Title')).toBeVisible();
}

const submit = (page: Page) => page.getByRole('button', { name: 'Submit' });

/** Read-only: every post (and file) record stored in the page's IndexedDB. */
async function storedPosts(page: Page) {
  return page.evaluate(
    () =>
      new Promise<
        { title: string; kind: string; body?: string; fileId?: string }[]
      >((resolve, reject) => {
        const open = indexedDB.open('funglr');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const req = db
            .transaction('posts', 'readonly')
            .objectStore('posts')
            .getAll();
          req.onerror = () => reject(req.error);
          req.onsuccess = () => {
            db.close();
            resolve(req.result);
          };
        };
      }),
  );
}

async function storedFileInfo(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ name: string; mime: string; size: number }[]>(
        (resolve, reject) => {
          const open = indexedDB.open('funglr');
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const db = open.result;
            const req = db
              .transaction('files', 'readonly')
              .objectStore('files')
              .getAll();
            req.onerror = () => reject(req.error);
            req.onsuccess = () => {
              db.close();
              resolve(
                req.result.map(f => ({
                  name: f.name,
                  mime: f.mime,
                  size: f.size,
                })),
              );
            };
          };
        },
      ),
  );
}

async function fillCommon(
  page: Page,
  title = 'A title',
  subject = 'A subject',
) {
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Subject').fill(subject);
}

test('07 compose routes keep their forms after a reload', async ({
  page,
}, testInfo) => {
  await signedUp(page, testInfo);
  const fields: Record<string, string[]> = {
    text: ['Title', 'Subject', 'Body'],
    image: ['Title', 'Subject', 'Image file'],
    audio: ['Title', 'Subject', 'Body', 'Audio file'],
  };
  for (const [kind, labels] of Object.entries(fields)) {
    await page.goto(`/compose/${kind}`);
    await page.reload();
    await expect(page).toHaveURL(new RegExp(`/compose/${kind}$`));
    for (const label of labels) {
      await expect(page.getByLabel(label)).toBeVisible();
    }
    await expect(submit(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible();
  }
});

test('15 each /compose/<kind> route shows its own form', async ({
  page,
}, testInfo) => {
  await signedUp(page, testInfo);
  await open(page, 'text');
  await expect(page.getByLabel('Body')).toBeVisible();
  await expect(page.getByLabel('Image file')).toHaveCount(0);
  await expect(page.getByLabel('Audio file')).toHaveCount(0);
  await open(page, 'image');
  await expect(page.getByLabel('Image file')).toBeVisible();
  await expect(page.getByLabel('Audio file')).toHaveCount(0);
  await open(page, 'audio');
  await expect(page.getByLabel('Audio file')).toBeVisible();
  await expect(page.getByLabel('Image file')).toHaveCount(0);
});

test('16 text post asks for Title, Subject and Body, all required', async ({
  page,
}, testInfo) => {
  await signedUp(page, testInfo);
  await open(page, 'text');
  await expect(page.getByLabel('Subject')).toBeVisible();
  await expect(page.getByLabel('Body')).toBeVisible();
  await expect(submit(page)).toBeDisabled();
  await page.getByLabel('Title').fill('Hello');
  await expect(submit(page)).toBeDisabled();
  await page.getByLabel('Subject').fill('World');
  await expect(submit(page)).toBeDisabled();
  await page.getByLabel('Body').fill('Some text');
  await expect(submit(page)).toBeEnabled();
  for (const label of ['Title', 'Subject', 'Body']) {
    await page.getByLabel(label).fill('');
    await expect(submit(page)).toBeDisabled();
    await page.getByLabel(label).fill('again');
    await expect(submit(page)).toBeEnabled();
  }
});

test('17 image post asks for Title, Subject and an Image file (png, jpg, gif), no Body', async ({
  page,
}, testInfo) => {
  await signedUp(page, testInfo);
  await open(page, 'image');
  await expect(page.getByLabel('Subject')).toBeVisible();
  await expect(page.getByLabel('Body')).toHaveCount(0);
  await expect(submit(page)).toBeDisabled();
  await fillCommon(page);
  await expect(submit(page)).toBeDisabled();
  const file = page.getByLabel('Image file');
  for (const accepted of [pngFile(), jpgFile(), gifFile()]) {
    await file.setInputFiles(accepted);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(submit(page)).toBeEnabled();
  }
  // Without Title the file alone is not enough.
  await page.getByLabel('Title').fill('');
  await expect(submit(page)).toBeDisabled();
  await page.getByLabel('Title').fill('Back');
  // Other types are refused.
  const refused: UploadFile[] = [
    { name: 'note.txt', mimeType: 'text/plain', buffer: pngFile().buffer },
    { name: 'pic.bmp', mimeType: 'image/bmp', buffer: pngFile().buffer },
    mp3File(),
  ];
  for (const wrong of refused) {
    await file.setInputFiles(wrong);
    await expect(page.getByRole('alert')).toHaveText(
      'Only png, jpg or gif images are accepted.',
    );
    await expect(submit(page)).toBeDisabled();
  }
});

test('18 audio post asks for Title, Subject and an Audio file (mp3, wav, ogg); Body is optional', async ({
  page,
}, testInfo) => {
  await signedUp(page, testInfo);
  await open(page, 'audio');
  await expect(page.getByLabel('Body')).toBeVisible();
  await expect(submit(page)).toBeDisabled();
  await fillCommon(page);
  await expect(submit(page)).toBeDisabled();
  const file = page.getByLabel('Audio file');
  for (const accepted of [mp3File(), wavFile(), oggFile()]) {
    await file.setInputFiles(accepted);
    await expect(page.getByRole('alert')).toHaveCount(0);
    // Body is still empty: Submit is enabled anyway.
    await expect(submit(page)).toBeEnabled();
  }
  await page.getByLabel('Body').fill('With a body');
  await expect(submit(page)).toBeEnabled();
  const refused: UploadFile[] = [
    { name: 'note.txt', mimeType: 'text/plain', buffer: mp3File().buffer },
    { name: 'clip.flac', mimeType: 'audio/flac', buffer: mp3File().buffer },
    pngFile(),
  ];
  for (const wrong of refused) {
    await file.setInputFiles(wrong);
    await expect(page.getByRole('alert')).toHaveText(
      'Only mp3, wav or ogg audio files are accepted.',
    );
    await expect(submit(page)).toBeDisabled();
  }
});

test('19 Submit stays disabled until valid and a file over 1 MB is refused with a message (image)', async ({
  page,
}, testInfo) => {
  await signedUp(page, testInfo);
  await open(page, 'image');
  await fillCommon(page);
  await expect(submit(page)).toBeDisabled();
  await page.getByLabel('Image file').setInputFiles(oversizeImage());
  await expect(page.getByRole('alert')).toHaveText(TOO_BIG);
  await expect(submit(page)).toBeDisabled();
  // Exactly 1 MB is allowed and clears the message.
  await page.getByLabel('Image file').setInputFiles(maxImage());
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(submit(page)).toBeEnabled();
});

test('19 a file over 1 MB is refused with a message (audio)', async ({
  page,
}, testInfo) => {
  await signedUp(page, testInfo);
  await open(page, 'audio');
  await fillCommon(page);
  await page.getByLabel('Audio file').setInputFiles(oversizeAudio());
  await expect(page.getByRole('alert')).toHaveText(TOO_BIG);
  await expect(submit(page)).toBeDisabled();
  await page.getByLabel('Audio file').setInputFiles(wavFile());
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(submit(page)).toBeEnabled();
});

test('20 Submit saves a text post and returns to /dashboard', async ({
  page,
}, testInfo) => {
  await signedUp(page, testInfo);
  await open(page, 'text');
  await page.getByLabel('Title').fill('Saved text');
  await page.getByLabel('Subject').fill('About saving');
  await page.getByLabel('Body').fill('Body of the text post');
  await submit(page).click();
  await expect(page).toHaveURL(dashboardUrl);
  const posts = await storedPosts(page);
  expect(posts).toHaveLength(1);
  expect(posts[0]).toMatchObject({
    title: 'Saved text',
    kind: 'text',
    body: 'Body of the text post',
  });
});

test('20 Submit saves image and audio posts with their files and returns to /dashboard', async ({
  page,
}, testInfo) => {
  await signedUp(page, testInfo);
  await open(page, 'image');
  await fillCommon(page, 'Saved image', 'Pixel');
  await page.getByLabel('Image file').setInputFiles(pngFile('keep.png'));
  await submit(page).click();
  await expect(page).toHaveURL(dashboardUrl);

  await open(page, 'audio');
  await fillCommon(page, 'Saved audio', 'Sound');
  await page.getByLabel('Audio file').setInputFiles(wavFile('keep.wav'));
  await submit(page).click();
  await expect(page).toHaveURL(dashboardUrl);

  const posts = await storedPosts(page);
  expect(posts.map(p => [p.title, p.kind]).sort()).toEqual([
    ['Saved audio', 'audio'],
    ['Saved image', 'image'],
  ]);
  for (const post of posts) {
    expect(post.fileId).toBeTruthy();
  }
  const files = await storedFileInfo(page);
  expect(files.map(f => [f.name, f.mime]).sort()).toEqual([
    ['keep.png', 'image/png'],
    ['keep.wav', 'audio/wav'],
  ]);
});

test('20 Cancel saves nothing and returns to /dashboard', async ({
  page,
}, testInfo) => {
  await signedUp(page, testInfo);
  for (const kind of ['text', 'image', 'audio'] as const) {
    await open(page, kind);
    await fillCommon(page, `Never ${kind}`, 'Not kept');
    if (kind === 'text') {
      await page.getByLabel('Body').fill('Not kept either');
    }
    if (kind === 'image') {
      await page.getByLabel('Image file').setInputFiles(pngFile());
    }
    if (kind === 'audio') {
      await page.getByLabel('Audio file').setInputFiles(mp3File());
    }
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page).toHaveURL(dashboardUrl);
  }
  expect(await storedPosts(page)).toHaveLength(0);
  expect(await storedFileInfo(page)).toHaveLength(0);
});
