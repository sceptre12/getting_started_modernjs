import { expect, Locator, Page } from '@playwright/test';

import { fixturePath, FixtureName } from './files';

// The post card: an article whose level-2 heading is the post title (AN-2).
export function postCard(page: Page, title: string): Locator {
  return page.getByRole('article').filter({
    has: page.getByRole('heading', { level: 2, name: title }),
  });
}

async function openCompose(
  page: Page,
  kind: 'Text' | 'Image' | 'Audio',
): Promise<Locator> {
  await page.goto('/dashboard');
  await page
    .getByRole('region', { name: 'Compose' })
    .getByRole('button', { name: kind })
    .click();
  await expect(page).toHaveURL(new RegExp(`/compose/${kind.toLowerCase()}$`));
  return page.locator('form');
}

export interface TextPost {
  title: string;
  subject: string;
  body: string;
}

export async function createTextPost(
  page: Page,
  post: TextPost,
): Promise<void> {
  const form = await openCompose(page, 'Text');
  await form.getByLabel('Title').fill(post.title);
  await form.getByLabel('Subject').fill(post.subject);
  await form.getByLabel('Body').fill(post.body);
  await form.getByRole('button', { name: 'Submit' }).click();
}

export interface FilePost {
  title: string;
  subject: string;
  file: FixtureName;
}

export async function createImagePost(
  page: Page,
  post: FilePost,
): Promise<void> {
  const form = await openCompose(page, 'Image');
  await form.getByLabel('Title').fill(post.title);
  await form.getByLabel('Subject').fill(post.subject);
  await form.getByLabel('Image file').setInputFiles(fixturePath(post.file));
  await form.getByRole('button', { name: 'Submit' }).click();
}

export interface AudioPost extends FilePost {
  body?: string;
}

export async function createAudioPost(
  page: Page,
  post: AudioPost,
): Promise<void> {
  const form = await openCompose(page, 'Audio');
  await form.getByLabel('Title').fill(post.title);
  await form.getByLabel('Subject').fill(post.subject);
  await form.getByLabel('Audio file').setInputFiles(fixturePath(post.file));
  if (post.body) {
    await form.getByLabel('Body').fill(post.body);
  }
  await form.getByRole('button', { name: 'Submit' }).click();
}
