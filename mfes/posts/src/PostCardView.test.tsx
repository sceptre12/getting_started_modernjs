import * as React from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from '@modern-js/runtime/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PostCard from './exposed/PostCard';
import PostPage from './exposed/PostPage';

type TestPost = {
  id: string;
  kind: 'text' | 'image' | 'audio';
  authorId: string;
  title: string;
  subject: string;
  body: string;
  file?: { name: string; mime: string; size: number; blob: Blob };
};

const state = vi.hoisted(() => ({
  session: 'u1' as string | null,
  sessionListeners: [] as Array<(d: { userId: string | null }) => void>,
  storeCalls: [] as Array<{ stores: string[]; deps: unknown[] }>,
}));
const deletePost = vi.hoisted(() => vi.fn(async (_id: string) => undefined));
const getPost = vi.hoisted(() => vi.fn());

const file = (name: string, mime: string) => ({
  name,
  mime,
  size: 3,
  blob: new Blob(['abc'], { type: mime }),
});
const posts: Record<string, TestPost> = {
  p1: {
    id: 'p1',
    kind: 'text',
    authorId: 'u1',
    title: 'My title',
    subject: 'My subject',
    body: 'My body',
  },
  img1: {
    id: 'img1',
    kind: 'image',
    authorId: 'u1',
    title: 'Fungi photo',
    subject: 's',
    body: 'b',
    file: file('a.png', 'image/png'),
  },
  img2: {
    id: 'img2',
    kind: 'image',
    authorId: 'u1',
    title: 'Second photo',
    subject: 's',
    body: 'b',
    file: file('b.png', 'image/png'),
  },
  imgNoFile: {
    id: 'imgNoFile',
    kind: 'image',
    authorId: 'u1',
    title: 'Photo without file',
    subject: 's',
    body: 'b',
  },
  aud1: {
    id: 'aud1',
    kind: 'audio',
    authorId: 'u1',
    title: 'Field recording',
    subject: 's',
    body: 'b',
    file: file('a.mp3', 'audio/mpeg'),
  },
  audNoFile: {
    id: 'audNoFile',
    kind: 'audio',
    authorId: 'u1',
    title: 'Recording without file',
    subject: 's',
    body: 'b',
  },
};
const users: Record<string, { firstName: string; lastName: string }> = {
  u1: { firstName: 'Ada', lastName: 'Lovelace' },
  u2: { firstName: 'Bo', lastName: 'Peep' },
  u3: { firstName: 'Cy', lastName: 'Young' },
};

vi.mock('@funglr/shared', () => ({
  getPost: (id: string) => getPost(id),
  getUser: async (id: string) => users[id],
  getSessionUserId: () => state.session,
  deletePost: (id: string) => deletePost(id),
  onSession: (cb: (d: { userId: string | null }) => void) => {
    state.sessionListeners.push(cb);
    return () => {
      state.sessionListeners = state.sessionListeners.filter(l => l !== cb);
    };
  },
  // same contract as the real useStore: reload when the table list or a dep changes
  useStore: <T,>(
    stores: string[],
    loader: () => Promise<T>,
    deps: readonly unknown[] = [],
  ) => {
    state.storeCalls.push({ stores, deps: [...deps] });
    const [v, setV] = React.useState<T | undefined>(undefined);
    React.useEffect(() => {
      let alive = true;
      loader().then(
        next => {
          if (alive) {
            setV(next);
          }
        },
        () => undefined,
      );
      return () => {
        alive = false;
      };
    }, [stores.join(','), ...deps]);
    return v;
  },
}));

// Spies for the engage remotes: they expose the props PostCardView passed.
vi.mock('mfe_engage/NotesCount', () => ({
  default: (p: { postId: string }) => (
    <i data-testid="notes" data-postid={p.postId} />
  ),
}));
vi.mock('mfe_engage/LikeButton', () => ({
  default: (p: { postId: string }) => (
    <i data-testid="like" data-postid={p.postId} />
  ),
}));
vi.mock('mfe_engage/ReblogButton', () => ({
  default: (p: { postId: string }) => (
    <i data-testid="reblog" data-postid={p.postId} />
  ),
}));
vi.mock('mfe_engage/CommentThread', () => ({
  default: (p: { postId: string; expanded: boolean }) => (
    <i
      data-testid="thread"
      data-postid={p.postId}
      data-expanded={String(p.expanded)}
    />
  ),
}));

const urlApi = window.URL as unknown as Record<string, unknown>;
const originalCreate = urlApi.createObjectURL;
const originalRevoke = urlApi.revokeObjectURL;
let counter = 0;
const createObjectURL = vi.fn((_b: Blob) => {
  counter += 1;
  return `blob:made-${counter}`;
});
const revokeObjectURL = vi.fn((_u: string) => undefined);

const settle = () => act(async () => undefined);
const attr = (testId: string, name: string) =>
  screen.getByTestId(testId).getAttribute(name);

describe('PostCardView', () => {
  beforeEach(() => {
    state.session = 'u1';
    state.sessionListeners = [];
    state.storeCalls = [];
    counter = 0;
    deletePost.mockReset();
    deletePost.mockImplementation(async () => undefined);
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
    urlApi.createObjectURL = createObjectURL;
    urlApi.revokeObjectURL = revokeObjectURL;
    getPost.mockReset();
    getPost.mockImplementation(async (id: string) => posts[id]);
  });

  afterEach(() => {
    cleanup();
    urlApi.createObjectURL = originalCreate;
    urlApi.revokeObjectURL = originalRevoke;
  });

  it('shows the subject and marks the article with its remote and post id', async () => {
    render(<PostCard postId="p1" />);
    const article = await screen.findByRole('article');
    expect(article.getAttribute('data-remote')).toBe('mfe_posts/PostCard');
    expect(article.getAttribute('data-postid')).toBe('p1');
    expect(screen.getByText('My subject')).toBeTruthy();
    expect(screen.getByText('My body')).toBeTruthy();
  });

  it('passes the post id to NotesCount, Like, Reblog and the comment thread', async () => {
    render(<PostCard postId="p1" />);
    await screen.findByRole('article');
    expect(attr('notes', 'data-postid')).toBe('p1');
    expect(attr('like', 'data-postid')).toBe('p1');
    expect(attr('reblog', 'data-postid')).toBe('p1');
    expect(attr('thread', 'data-postid')).toBe('p1');
  });

  it('keeps the comment thread collapsed on PostCard and expands it on PostPage', async () => {
    const card = render(<PostCard postId="p1" />);
    await screen.findByRole('article');
    expect(attr('thread', 'data-expanded')).toBe('false');
    card.unmount();

    render(
      <MemoryRouter initialEntries={['/post/p1']}>
        <Routes>
          <Route path="/post/:postId" element={<PostPage />} />
        </Routes>
      </MemoryRouter>,
    );
    await screen.findByRole('article');
    expect(attr('thread', 'data-expanded')).toBe('true');
    expect(attr('thread', 'data-postid')).toBe('p1');
  });

  it('renders nothing for a post that does not exist', async () => {
    const { container } = render(<PostCard postId="gone" />);
    await vi.waitFor(() => expect(getPost).toHaveBeenCalledWith('gone'));
    await settle();
    expect(container.innerHTML).toBe('');
  });

  it('PostPage renders nothing without a postId route param', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<PostPage />} />
        </Routes>
      </MemoryRouter>,
    );
    await settle();
    expect(container.innerHTML).toBe('');
    expect(getPost).not.toHaveBeenCalled();
  });

  it('subscribes to the posts and users tables', async () => {
    render(<PostCard postId="p1" />);
    await screen.findByRole('article');
    const tables = state.storeCalls[0].stores;
    expect([...tables].sort()).toEqual(['posts', 'users']);
  });

  it('reloads when the post id changes', async () => {
    const { rerender } = render(<PostCard postId="p1" />);
    await screen.findByRole('heading', { name: 'My title' });
    rerender(<PostCard postId="img1" />);
    expect(
      await screen.findByRole('heading', { name: 'Fungi photo' }),
    ).toBeTruthy();
    expect(screen.getByRole('article').getAttribute('data-postid')).toBe(
      'img1',
    );
  });

  it('reloads when the reblogger changes', async () => {
    const { rerender } = render(<PostCard postId="p1" rebloggedBy="u2" />);
    expect(await screen.findByText('Reblogged by Bo Peep')).toBeTruthy();
    rerender(<PostCard postId="p1" rebloggedBy="u3" />);
    expect(await screen.findByText('Reblogged by Cy Young')).toBeTruthy();
  });

  it('shows no Reblogged by line when nobody reblogged', async () => {
    render(<PostCard postId="p1" />);
    await screen.findByRole('article');
    expect(screen.queryByText(/Reblogged by/)).toBeNull();
  });

  it('shows Delete post as a non-submitting button that deletes this post', async () => {
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <PostCard postId="p1" />
      </form>,
    );
    const button = await screen.findByRole('button', { name: 'Delete post' });
    expect(button.getAttribute('type')).toBe('button');
    act(() => button.click());
    expect(deletePost).toHaveBeenCalledTimes(1);
    expect(deletePost).toHaveBeenCalledWith('p1');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('attaches a failure handler so a failed delete is swallowed', async () => {
    const handlers: Array<ReturnType<typeof vi.spyOn>> = [];
    deletePost.mockImplementation(() => {
      const failing = Promise.reject(new Error('store failed'));
      handlers.push(vi.spyOn(failing, 'catch'));
      return failing as Promise<undefined>;
    });
    render(<PostCard postId="p1" />);
    const button = await screen.findByRole('button', { name: 'Delete post' });
    act(() => button.click());
    await settle();
    expect(handlers).toHaveLength(1);
    expect(handlers[0]).toHaveBeenCalledTimes(1);
    expect(deletePost).toHaveBeenCalledWith('p1');
    expect(screen.getByRole('article')).toBeTruthy();
  });

  it('follows a session change: Delete post appears on login and disappears on logout', async () => {
    state.session = null;
    render(<PostCard postId="p1" />);
    await screen.findByRole('article');
    expect(screen.queryByRole('button', { name: 'Delete post' })).toBeNull();
    expect(state.sessionListeners).toHaveLength(1);
    act(() => state.sessionListeners.forEach(l => l({ userId: 'u2' })));
    expect(screen.queryByRole('button', { name: 'Delete post' })).toBeNull();
    act(() => state.sessionListeners.forEach(l => l({ userId: 'u1' })));
    expect(screen.getByRole('button', { name: 'Delete post' })).toBeTruthy();
    act(() => state.sessionListeners.forEach(l => l({ userId: null })));
    expect(screen.queryByRole('button', { name: 'Delete post' })).toBeNull();
  });

  it('unsubscribes from the session event on unmount', async () => {
    const { unmount } = render(<PostCard postId="p1" />);
    await screen.findByRole('article');
    expect(state.sessionListeners).toHaveLength(1);
    unmount();
    expect(state.sessionListeners).toHaveLength(0);
  });

  it('hides Delete post when nobody is signed in', async () => {
    state.session = null;
    render(<PostCard postId="p1" />);
    await screen.findByRole('article');
    expect(screen.queryByRole('button', { name: 'Delete post' })).toBeNull();
  });

  describe('image post', () => {
    it('shows the stored file as an image whose alt is the title', async () => {
      render(<PostCard postId="img1" />);
      const img = await screen.findByRole('img', { name: 'Fungi photo' });
      expect(img.getAttribute('src')).toBe('blob:made-1');
      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(createObjectURL).toHaveBeenCalledWith(posts.img1.file?.blob);
      expect(document.querySelector('audio')).toBeNull();
    });

    it('revokes the object URL on unmount', async () => {
      const { unmount } = render(<PostCard postId="img1" />);
      await screen.findByRole('img');
      expect(revokeObjectURL).not.toHaveBeenCalled();
      unmount();
      expect(revokeObjectURL).toHaveBeenCalledTimes(1);
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:made-1');
    });

    it('revokes the old URL and creates a new one when the file changes', async () => {
      const { rerender } = render(<PostCard postId="img1" />);
      await screen.findByRole('img', { name: 'Fungi photo' });
      rerender(<PostCard postId="img2" />);
      const img = await screen.findByRole('img', { name: 'Second photo' });
      expect(img.getAttribute('src')).toBe('blob:made-2');
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:made-1');
      expect(createObjectURL).toHaveBeenCalledWith(posts.img2.file?.blob);
    });

    it('keeps the object URL across a reload that returns an equal file in a new Blob', async () => {
      const copy = () => ({
        ...posts.img1,
        file: {
          ...(posts.img1.file as NonNullable<TestPost['file']>),
          blob: new Blob(['abc'], { type: 'image/png' }),
        },
      });
      getPost.mockImplementation(async () => copy());
      const { rerender } = render(<PostCard postId="img1" rebloggedBy="u2" />);
      await screen.findByRole('img', { name: 'Fungi photo' });
      expect(getPost).toHaveBeenCalledTimes(1);
      rerender(<PostCard postId="img1" rebloggedBy="u3" />);
      await screen.findByText('Reblogged by Cy Young');
      expect(getPost).toHaveBeenCalledTimes(2);
      expect(screen.getByRole('img').getAttribute('src')).toBe('blob:made-1');
      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(revokeObjectURL).not.toHaveBeenCalled();
    });

    it('replaces the object URL when the same post comes back with a different file', async () => {
      const { rerender } = render(<PostCard postId="img1" rebloggedBy="u2" />);
      await screen.findByRole('img', { name: 'Fungi photo' });
      getPost.mockImplementation(async () => ({
        ...posts.img1,
        file: {
          name: 'a.png',
          mime: 'image/png',
          size: 99,
          blob: new Blob(['different'], { type: 'image/png' }),
        },
      }));
      rerender(<PostCard postId="img1" rebloggedBy="u3" />);
      await vi.waitFor(() =>
        expect(screen.getByRole('img').getAttribute('src')).toBe('blob:made-2'),
      );
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:made-1');
      expect(createObjectURL).toHaveBeenCalledTimes(2);
    });

    it('never shows the previous post URL on the new post while the new URL is made', async () => {
      const seen: Array<string | null> = [];
      const { rerender } = render(<PostCard postId="img1" />);
      await screen.findByRole('img', { name: 'Fungi photo' });
      const watch = new MutationObserver(() => {
        const el = document.querySelector('img');
        seen.push(el ? `${el.alt}|${el.src}` : null);
      });
      watch.observe(document.body, {
        subtree: true,
        attributes: true,
        childList: true,
      });
      rerender(<PostCard postId="img2" />);
      await screen.findByRole('img', { name: 'Second photo' });
      await settle();
      watch.disconnect();
      expect(seen).not.toContain('Second photo|blob:made-1');
    });

    it('drops the image when the next post has no file', async () => {
      const { rerender } = render(<PostCard postId="img1" />);
      await screen.findByRole('img', { name: 'Fungi photo' });
      rerender(<PostCard postId="imgNoFile" />);
      await screen.findByRole('heading', { name: 'Photo without file' });
      expect(screen.queryByRole('img')).toBeNull();
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:made-1');
    });

    it('renders no image for an image post without a file', async () => {
      render(<PostCard postId="imgNoFile" />);
      await screen.findByRole('heading', { name: 'Photo without file' });
      expect(screen.queryByRole('img')).toBeNull();
      expect(createObjectURL).not.toHaveBeenCalled();
    });

    it('renders no image and does not throw when the browser has no createObjectURL', async () => {
      urlApi.createObjectURL = undefined;
      render(<PostCard postId="img1" />);
      await screen.findByRole('heading', { name: 'Fungi photo' });
      await settle();
      expect(screen.queryByRole('img')).toBeNull();
    });

    it('shows no image for a text post', async () => {
      render(<PostCard postId="p1" />);
      await screen.findByRole('article');
      expect(screen.queryByRole('img')).toBeNull();
      expect(createObjectURL).not.toHaveBeenCalled();
    });
  });

  describe('audio post', () => {
    it('plays the stored file in an audio element with controls', async () => {
      const { container } = render(<PostCard postId="aud1" />);
      await screen.findByRole('heading', { name: 'Field recording' });
      await vi.waitFor(() =>
        expect(container.querySelector('audio')).not.toBeNull(),
      );
      const audio = container.querySelector('audio') as HTMLAudioElement;
      expect(audio.hasAttribute('controls')).toBe(true);
      expect(audio.getAttribute('src')).toBe('blob:made-1');
      expect(createObjectURL).toHaveBeenCalledWith(posts.aud1.file?.blob);
      expect(screen.queryByRole('img')).toBeNull();
    });

    it('renders no audio element for an audio post without a file', async () => {
      const { container } = render(<PostCard postId="audNoFile" />);
      await screen.findByRole('heading', { name: 'Recording without file' });
      expect(container.querySelector('audio')).toBeNull();
    });
  });
});
