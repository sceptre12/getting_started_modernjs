import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter, useLocation } from '@modern-js/runtime/router';
import {
  closeDb,
  endSession,
  getAll,
  onChange,
  startSession,
  type PostKind,
} from '@funglr/contract';
import ComposePage from '../src/exposed/ComposePage';

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

function setup(kind: PostKind) {
  render(
    <MemoryRouter initialEntries={[`/compose/${kind}`]}>
      <ComposePage kind={kind} />
      <Where />
    </MemoryRouter>,
  );
}

const submit = () => screen.getByRole('button', { name: 'Submit' });
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const choose = (label: string, file: File) =>
  fireEvent.change(screen.getByLabelText(label), { target: { files: [file] } });
const bytes = (name: string, mime: string, size: number) =>
  new File([new Uint8Array(size)], name, { type: mime });

beforeEach(async () => {
  await closeDb();
  indexedDB.deleteDatabase('funglr');
  window.localStorage.clear();
  startSession('author-1');
});
afterEach(() => {
  cleanup();
  endSession();
});

describe('16 text post form', () => {
  it('has Title, Subject, Body and no file field', () => {
    setup('text');
    for (const label of ['Title', 'Subject', 'Body']) {
      expect(screen.getByLabelText(label)).toBeTruthy();
    }
    expect(screen.queryByLabelText('Image file')).toBeNull();
    expect(screen.queryByLabelText('Audio file')).toBeNull();
  });
});

describe('17 image post form', () => {
  it('has Title, Subject, Image file and no Body', () => {
    setup('image');
    for (const label of ['Title', 'Subject', 'Image file']) {
      expect(screen.getByLabelText(label)).toBeTruthy();
    }
    expect(screen.queryByLabelText('Body')).toBeNull();
    const input = screen.getByLabelText<HTMLInputElement>('Image file');
    expect(input.type).toBe('file');
    expect(input.accept).toContain('.png');
  });
});

describe('18 audio post form', () => {
  it('has Title, Subject, Body and Audio file; Body is optional', () => {
    setup('audio');
    for (const label of ['Title', 'Subject', 'Body', 'Audio file']) {
      expect(screen.getByLabelText(label)).toBeTruthy();
    }
    type('Title', 'T');
    type('Subject', 'S');
    choose('Audio file', bytes('a.mp3', 'audio/mpeg', 5));
    expect((submit() as HTMLButtonElement).disabled).toBe(false);
  });
});

describe('19 Submit and the size limit', () => {
  it('keeps Submit disabled until every required text field is filled', () => {
    setup('text');
    expect((submit() as HTMLButtonElement).disabled).toBe(true);
    type('Title', 'T');
    type('Subject', 'S');
    expect((submit() as HTMLButtonElement).disabled).toBe(true);
    type('Body', 'B');
    expect((submit() as HTMLButtonElement).disabled).toBe(false);
    type('Title', '');
    expect((submit() as HTMLButtonElement).disabled).toBe(true);
  });

  it('refuses a 1 048 577-byte image with a message and keeps Submit disabled', async () => {
    setup('image');
    type('Title', 'T');
    type('Subject', 'S');
    choose('Image file', bytes('big.png', 'image/png', 1048577));
    expect((await screen.findByRole('alert')).textContent).toBe(
      'File is larger than 1 MB.',
    );
    expect((submit() as HTMLButtonElement).disabled).toBe(true);
  });

  it('accepts a file of exactly 1 MB and clears the message on a good choice', async () => {
    setup('image');
    type('Title', 'T');
    type('Subject', 'S');
    choose('Image file', bytes('big.png', 'image/png', 1048577));
    await screen.findByRole('alert');
    choose('Image file', bytes('max.png', 'image/png', 1048576));
    expect(screen.queryByRole('alert')).toBeNull();
    expect((submit() as HTMLButtonElement).disabled).toBe(false);
  });

  it('refuses a file of the wrong type', async () => {
    setup('audio');
    type('Title', 'T');
    type('Subject', 'S');
    choose('Audio file', bytes('pic.png', 'image/png', 5));
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Only mp3, wav or ogg audio files are accepted.',
    );
    expect((submit() as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('20 Submit and Cancel', () => {
  it('Submit saves the post, announces the change and returns to /dashboard', async () => {
    const changed: string[][] = [];
    const off = onChange(['posts'], stores => changed.push(stores));
    setup('text');
    type('Title', '  Hello ');
    type('Subject', 'World');
    type('Body', 'Some body');
    fireEvent.click(submit());
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe('/dashboard'),
    );
    off();
    const posts = await getAll('posts');
    expect(posts).toHaveLength(1);
    expect(posts[0]).toMatchObject({
      authorId: 'author-1',
      kind: 'text',
      title: 'Hello',
      subject: 'World',
      body: 'Some body',
    });
    expect(posts[0].fileId).toBeUndefined();
    expect(changed.length).toBeGreaterThan(0);
  });

  it('Submit stores an image post with its file bytes', async () => {
    setup('image');
    type('Title', 'Pic');
    type('Subject', 'S');
    choose('Image file', bytes('p.jpg', '', 7));
    fireEvent.click(submit());
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe('/dashboard'),
    );
    const [post] = await getAll('posts');
    const [stored] = await getAll('files');
    expect(post.kind).toBe('image');
    expect(post.body).toBeUndefined();
    expect(post.fileId).toBe(stored.id);
    expect(stored).toMatchObject({
      postId: post.id,
      name: 'p.jpg',
      mime: 'image/jpeg',
      size: 7,
    });
    expect(stored.data.byteLength).toBe(7);
  });

  it('Submit keeps an audio post without Body', async () => {
    setup('audio');
    type('Title', 'Song');
    type('Subject', 'S');
    choose('Audio file', bytes('s.ogg', 'audio/ogg', 4));
    fireEvent.click(submit());
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe('/dashboard'),
    );
    const [post] = await getAll('posts');
    expect(post.kind).toBe('audio');
    expect(post.body).toBeUndefined();
  });

  it('Cancel saves nothing and returns to /dashboard', async () => {
    setup('text');
    type('Title', 'T');
    type('Subject', 'S');
    type('Body', 'B');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByTestId('where').textContent).toBe('/dashboard');
    expect(await getAll('posts')).toHaveLength(0);
    expect(await getAll('files')).toHaveLength(0);
  });

  it('asks for sign in when there is no session', () => {
    endSession();
    setup('text');
    expect(screen.getByText('Sign in required')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Submit' })).toBeNull();
  });
});
