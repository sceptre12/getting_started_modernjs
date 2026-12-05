import {
  DATA_CHANGED_EVENT,
  createUser,
  listPosts,
  setSession,
} from '@funglr/shared';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import App from './App';

const router = vi.hoisted(() => ({
  pathname: '/compose/text',
  navigate: vi.fn(),
}));

vi.mock('@modern-js/runtime/router', () => ({
  useNavigate: () => router.navigate,
  useLocation: () => ({ pathname: router.pathname }),
}));

const ONE_MB = 1048576;

function makeFile(name: string, size: number, type: string): File {
  return new File([new Uint8Array(size)], name, { type });
}

async function signIn(): Promise<string> {
  const user = await createUser({
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'ada@example.com',
    password: 'secret-password',
  });
  setSession(user.id);
  return user.id;
}

function submitButton(): HTMLButtonElement {
  return screen.getByRole('button', { name: 'Submit' });
}

describe('compose App', () => {
  beforeEach(() => {
    router.pathname = '/compose/text';
    router.navigate.mockReset();
  });

  it('renders nothing on a path it does not serve', () => {
    router.pathname = '/compose/video';
    const { container } = render(<App />);
    expect(container.innerHTML).toBe('');
  });

  it('asks for a demo session when there is none', () => {
    render(<App />);
    expect(
      screen.getByText('Start a demo session from the index page'),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Submit' })).toBeNull();
  });

  describe('text form', () => {
    it('has Title, Subject and Body fields and Submit disabled until all are filled', async () => {
      await signIn();
      render(<App />);
      const form = screen.getByRole('form', { name: 'New text post' });
      expect(form).toBeTruthy();
      expect(submitButton().disabled).toBe(true);
      await userEvent.type(screen.getByLabelText('Title'), 'Hello');
      await userEvent.type(screen.getByLabelText('Subject'), 'Greeting');
      expect(submitButton().disabled).toBe(true);
      await userEvent.type(screen.getByLabelText('Body'), '   ');
      expect(submitButton().disabled).toBe(true);
      await userEvent.type(screen.getByLabelText('Body'), 'World');
      expect(submitButton().disabled).toBe(false);
      await userEvent.clear(screen.getByLabelText('Title'));
      expect(submitButton().disabled).toBe(true);
    });

    it('saves one post, emits one posts event and goes to /dashboard', async () => {
      const userId = await signIn();
      const events: string[] = [];
      const listener = (event: Event) => {
        const { store } = (event as CustomEvent<{ store: string }>).detail;
        events.push(store);
      };
      window.addEventListener(DATA_CHANGED_EVENT, listener);
      render(<App />);
      await userEvent.type(screen.getByLabelText('Title'), 'Hello');
      await userEvent.type(screen.getByLabelText('Subject'), 'Greeting');
      await userEvent.type(screen.getByLabelText('Body'), 'World');
      await userEvent.click(submitButton());
      await waitFor(() =>
        expect(router.navigate).toHaveBeenCalledWith('/dashboard'),
      );
      window.removeEventListener(DATA_CHANGED_EVENT, listener);
      const posts = await listPosts();
      expect(posts).toHaveLength(1);
      expect(posts[0]).toMatchObject({
        authorId: userId,
        kind: 'text',
        title: 'Hello',
        subject: 'Greeting',
        body: 'World',
      });
      expect(events.filter(store => store === 'posts')).toHaveLength(1);
    });

    it('Cancel saves nothing and goes to /dashboard', async () => {
      await signIn();
      render(<App />);
      await userEvent.type(screen.getByLabelText('Title'), 'Hello');
      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(router.navigate).toHaveBeenCalledWith('/dashboard');
      expect(await listPosts()).toHaveLength(0);
    });
  });

  describe('image form', () => {
    beforeEach(() => {
      router.pathname = '/compose/image';
    });

    async function fillTexts() {
      await userEvent.type(screen.getByLabelText('Title'), 'Pic');
      await userEvent.type(screen.getByLabelText('Subject'), 'Photo');
    }

    it('needs title, subject and a file', async () => {
      await signIn();
      render(<App />);
      expect(screen.getByRole('form', { name: 'New image post' })).toBeTruthy();
      await fillTexts();
      expect(submitButton().disabled).toBe(true);
      await userEvent.upload(
        screen.getByLabelText('Image file'),
        makeFile('a.png', 10, 'image/png'),
      );
      expect(submitButton().disabled).toBe(false);
    });

    it('accepts exactly 1048576 bytes and stores a Blob', async () => {
      await signIn();
      render(<App />);
      await fillTexts();
      await userEvent.upload(
        screen.getByLabelText('Image file'),
        makeFile('edge.png', ONE_MB, 'image/png'),
      );
      expect(screen.queryByRole('alert')).toBeNull();
      expect(submitButton().disabled).toBe(false);
      await userEvent.click(submitButton());
      await waitFor(() =>
        expect(router.navigate).toHaveBeenCalledWith('/dashboard'),
      );
      const [post] = await listPosts();
      expect(post.kind).toBe('image');
      expect(post.file?.size).toBe(ONE_MB);
      expect(post.file?.mimeType).toBe('image/png');
      // fake-indexeddb structured-clones the Blob into a plain object, so the
      // read-back is only checked to be stored and not a data URL (ST-3).
      expect(post.file?.data).toBeDefined();
      expect(typeof post.file?.data).not.toBe('string');
    });

    it('refuses a file over the limit', async () => {
      await signIn();
      render(<App />);
      await fillTexts();
      await userEvent.upload(
        screen.getByLabelText('Image file'),
        makeFile('big.png', ONE_MB + 1, 'image/png'),
      );
      expect(screen.getByRole('alert').textContent).toBe(
        'File is larger than 1 MB',
      );
      expect(submitButton().disabled).toBe(true);
    });

    it('refuses a wrong type and recovers on a valid file', async () => {
      await signIn();
      render(<App />);
      await fillTexts();
      const input = screen.getByLabelText('Image file');
      await userEvent.upload(input, makeFile('a.mp3', 10, 'audio/mpeg'));
      expect(screen.getByRole('alert').textContent).toBe(
        'File type is not accepted',
      );
      expect(submitButton().disabled).toBe(true);
      await userEvent.upload(input, makeFile('b.gif', 10, 'image/gif'));
      expect(screen.queryByRole('alert')).toBeNull();
      expect(submitButton().disabled).toBe(false);
    });
  });

  describe('audio form', () => {
    beforeEach(() => {
      router.pathname = '/compose/audio';
    });

    it('saves with an empty body (optional)', async () => {
      await signIn();
      render(<App />);
      expect(screen.getByRole('form', { name: 'New audio post' })).toBeTruthy();
      await userEvent.type(screen.getByLabelText('Title'), 'Song');
      await userEvent.type(screen.getByLabelText('Subject'), 'Music');
      await userEvent.upload(
        screen.getByLabelText('Audio file'),
        makeFile('s.wav', 20, 'audio/x-wav'),
      );
      expect(submitButton().disabled).toBe(false);
      await userEvent.click(submitButton());
      await waitFor(() =>
        expect(router.navigate).toHaveBeenCalledWith('/dashboard'),
      );
      const [post] = await listPosts();
      expect(post.kind).toBe('audio');
      expect(post.body).toBeUndefined();
      expect(post.file?.name).toBe('s.wav');
    });

    it('refuses an image file and an over-limit audio file', async () => {
      await signIn();
      render(<App />);
      await userEvent.type(screen.getByLabelText('Title'), 'Song');
      await userEvent.type(screen.getByLabelText('Subject'), 'Music');
      const input = screen.getByLabelText('Audio file');
      await userEvent.upload(input, makeFile('p.png', 10, 'image/png'));
      expect(screen.getByRole('alert').textContent).toBe(
        'File type is not accepted',
      );
      await userEvent.upload(input, makeFile('l.ogg', ONE_MB + 1, 'audio/ogg'));
      expect(screen.getByRole('alert').textContent).toBe(
        'File is larger than 1 MB',
      );
      expect(submitButton().disabled).toBe(true);
    });
  });
});
