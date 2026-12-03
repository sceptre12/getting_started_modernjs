import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from '@modern-js/runtime/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FeedItem, User } from '@funglr/shared';

import FollowButton from './exposed/FollowButton';
import People from './exposed/People';
import Profile from './exposed/Profile';

const db = vi.hoisted(() => ({
  session: null as string | null,
  users: [] as User[],
  follows: new Set<string>(),
  items: {} as Record<string, FeedItem[]>,
}));

vi.mock('@funglr/shared', async () => {
  const actual = await vi.importActual<typeof import('@funglr/shared')>(
    '@funglr/shared',
  );
  const change = (id: string, op: 'put' | 'delete') =>
    actual.emitChange({ store: 'follows', op, id });
  return {
    ...actual,
    getSessionUserId: () => db.session,
    listUsers: async () => db.users,
    getUser: async (id: string) => db.users.find(u => u.id === id),
    getPost: async (id: string) =>
      Object.values(db.items)
        .flat()
        .find(i => i.post.id === id)?.post,
    listProfileItems: async (id: string) => db.items[id] ?? [],
    isFollowing: async (a: string, b: string) => db.follows.has(`${a}:${b}`),
    countFollowers: async (id: string) =>
      [...db.follows].filter(f => f.endsWith(`:${id}`)).length,
    countFollowing: async (id: string) =>
      [...db.follows].filter(f => f.startsWith(`${id}:`)).length,
    follow: async (a: string, b: string) => {
      if (a === b) {
        return;
      }
      db.follows.add(`${a}:${b}`);
      change(`${a}:${b}`, 'put');
    },
    unfollow: async (a: string, b: string) => {
      db.follows.delete(`${a}:${b}`);
      change(`${a}:${b}`, 'delete');
    },
  };
});

const user = (id: string, firstName: string, lastName: string): User => ({
  id,
  firstName,
  lastName,
  email: `${id}@x.io`,
  passwordHash: '',
  createdAt: 1,
});
const post = (id: string, authorId: string, createdAt: number) => ({
  id,
  kind: 'text' as const,
  authorId,
  title: `Title ${id}`,
  subject: `Subject ${id}`,
  body: `Body ${id}`,
  createdAt,
});

const flush = () => act(async () => undefined);

beforeEach(() => {
  db.session = 'a';
  db.users = [user('a', 'Ada', 'Lovelace'), user('b', 'Bob', 'Stone')];
  db.follows = new Set();
  db.items = {
    b: [
      { post: post('p2', 'b', 20), at: 20 },
      { post: post('p1', 'a', 5), rebloggedBy: 'b', at: 10 },
    ],
  };
});
afterEach(cleanup);

describe('FollowButton', () => {
  it('shows exactly one of Follow or Unfollow and toggles it', async () => {
    render(<FollowButton userId="b" />);
    await flush();
    expect(screen.getByRole('button', { name: 'Follow' })).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Unfollow' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Follow' }));
    await flush();
    expect(screen.getByRole('button', { name: 'Unfollow' })).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Follow' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Unfollow' }));
    await flush();
    expect(screen.getByRole('button', { name: 'Follow' })).not.toBeNull();
  });

  it('is not offered for yourself', async () => {
    render(<FollowButton userId="a" />);
    await flush();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('is not offered when logged out', async () => {
    db.session = null;
    render(<FollowButton userId="b" />);
    await flush();
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('People', () => {
  it('lists every other user with a profile link and a follow button', async () => {
    render(
      <MemoryRouter>
        <People />
      </MemoryRouter>,
    );
    await flush();
    const link = screen.getByRole('link', { name: 'Bob Stone' });
    expect(link.getAttribute('href')).toBe('/user/b');
    expect(screen.queryByText('Ada Lovelace')).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});

describe('Profile', () => {
  const mount = (id: string) =>
    render(
      <MemoryRouter initialEntries={[`/user/${id}`]}>
        <Routes>
          <Route path="/user/:userId" element={<Profile />} />
        </Routes>
      </MemoryRouter>,
    );

  it('shows name, counts and the items newest first', async () => {
    db.follows.add('a:b');
    mount('b');
    await flush();
    expect(screen.getByRole('heading', { name: 'Bob Stone' })).not.toBeNull();
    expect(screen.getByText('1 followers')).not.toBeNull();
    expect(screen.getByText('0 following')).not.toBeNull();
    const cards = screen.getAllByRole('article');
    expect(cards.map(c => c.getAttribute('data-postid'))).toEqual(['p2', 'p1']);
    expect(screen.getByText('Reblogged by Bob Stone')).not.toBeNull();
    expect(screen.getByText('Source Ada Lovelace')).not.toBeNull();
  });

  it('updates the counts at once when Follow is clicked', async () => {
    mount('b');
    await flush();
    expect(screen.getByText('0 followers')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Follow' }));
    await flush();
    expect(screen.getByText('1 followers')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Unfollow' })).not.toBeNull();
  });

  it('renders user text as text, not HTML', async () => {
    db.users = [user('a', 'Ada', 'L'), user('b', '<b>Bo</b>', 'S')];
    mount('b');
    await flush();
    expect(screen.getByRole('heading', { name: '<b>Bo</b> S' })).not.toBeNull();
  });

  it('says so for an unknown user', async () => {
    mount('zzz');
    await flush();
    expect(screen.getByText('User not found')).not.toBeNull();
  });
});
