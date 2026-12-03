import * as React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from '@modern-js/runtime/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PostCard from './PostCard';
import PostPage from './PostPage';

const deletePost = vi.fn(async (_id: string) => undefined);
let session: string | null = 'u1';

vi.mock('@funglr/shared', () => ({
  getPost: async (id: string) =>
    id === 'p1'
      ? {
          id: 'p1',
          kind: 'text',
          authorId: 'u1',
          title: 'My title',
          subject: 'My subject',
          body: '<b>raw</b>',
        }
      : undefined,
  getUser: async (id: string) =>
    id === 'u1'
      ? { firstName: 'Ada', lastName: 'Lovelace' }
      : { firstName: 'Bo', lastName: 'Peep' },
  getSessionUserId: () => session,
  deletePost: (id: string) => deletePost(id),
  onSession: () => () => undefined,
  notesCount: async () => 3,
  listComments: async () => [{ id: 'c1', body: 'nice' }],
  useStore: <T,>(_stores: string[], loader: () => Promise<T> | T) => {
    const [v, setV] = React.useState<T | undefined>(undefined);
    React.useEffect(() => {
      Promise.resolve(loader()).then(setV, () => undefined);
    }, []);
    return v;
  },
}));

describe('mfe_posts exposed modules', () => {
  afterEach(cleanup);

  beforeEach(() => {
    session = 'u1';
    deletePost.mockClear();
  });

  it('PostCard renders an article with the title heading, byline and text-only body', async () => {
    render(<PostCard postId="p1" />);
    expect(
      await screen.findByRole('heading', { name: 'My title' }),
    ).toBeTruthy();
    expect(await screen.findByRole('article')).toBeTruthy();
    expect(await screen.findByText('Source Ada Lovelace')).toBeTruthy();
    expect(await screen.findByText('<b>raw</b>')).toBeTruthy();
    expect(await screen.findByText('3 notes')).toBeTruthy();
  });

  it('PostCard shows Reblogged by and Delete post only for the author', async () => {
    const { unmount } = render(<PostCard postId="p1" rebloggedBy="u2" />);
    expect(await screen.findByText('Reblogged by Bo Peep')).toBeTruthy();
    expect(
      await screen.findByRole('button', { name: 'Delete post' }),
    ).toBeTruthy();
    unmount();
    session = 'u2';
    render(<PostCard postId="p1" />);
    await screen.findByRole('heading', { name: 'My title' });
    expect(screen.queryByRole('button', { name: 'Delete post' })).toBeNull();
  });

  it('PostPage renders the card for the route postId with Like and Reblog', async () => {
    render(
      <MemoryRouter initialEntries={['/post/p1']}>
        <Routes>
          <Route path="/post/:postId" element={<PostPage />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole('heading', { name: 'My title' }),
    ).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Like' })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Reblog' })).toBeTruthy();
    expect(await screen.findByText('nice')).toBeTruthy();
  });
});
