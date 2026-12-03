import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from '@modern-js/runtime/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearSession, setSession } from '@funglr/shared';
import type { FeedItem, User } from '@funglr/shared';

import FollowButton from './exposed/FollowButton';
import People from './exposed/People';
import Profile from './exposed/Profile';

const db = vi.hoisted(() => ({
  session: null as string | null,
  users: [] as User[],
  follows: new Set<string>(),
  items: {} as Record<string, FeedItem[]>,
  hold: null as Promise<void> | null,
  failWrites: false,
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
    getUser: async (id: string) => {
      if (id === 'b' && db.hold) {
        await db.hold;
      }
      return db.users.find(u => u.id === id);
    },
    getPost: async (id: string) =>
      Object.values(db.items)
        .flat()
        .find(i => i.post.id === id)?.post,
    // Like shared's newestFirst: the DOM order must follow what is returned.
    listProfileItems: async (id: string) => [...(db.items[id] ?? [])],
    isFollowing: async (a: string, b: string) => db.follows.has(`${a}:${b}`),
    countFollowers: async (id: string) =>
      [...db.follows].filter(f => f.endsWith(`:${id}`)).length,
    countFollowing: async (id: string) =>
      [...db.follows].filter(f => f.startsWith(`${id}:`)).length,
    follow: async (a: string, b: string) => {
      if (db.failWrites) {
        throw new Error('write failed');
      }
      if (a === b) {
        return;
      }
      db.follows.add(`${a}:${b}`);
      change(`${a}:${b}`, 'put');
    },
    unfollow: async (a: string, b: string) => {
      if (db.failWrites) {
        throw new Error('write failed');
      }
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
  db.hold = null;
  db.failWrites = false;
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

  it('swallows a failed write and stays usable', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    render(<FollowButton userId="b" />);
    await flush();
    db.failWrites = true;
    fireEvent.click(screen.getByRole('button', { name: 'Follow' }));
    await flush();
    await new Promise(resolve => setTimeout(resolve, 0));
    process.off('unhandledRejection', unhandled);
    expect(unhandled).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Follow' })).not.toBeNull();
    db.failWrites = false;
    fireEvent.click(screen.getByRole('button', { name: 'Follow' }));
    await flush();
    expect(screen.getByRole('button', { name: 'Unfollow' })).not.toBeNull();
  });

  it('does not apply following state to a new user', async () => {
    db.users.push(user('c', 'Cy', 'Dee'));
    db.follows.add('a:b');
    const view = render(<FollowButton userId="b" />);
    await flush();
    expect(screen.getByRole('button', { name: 'Unfollow' })).not.toBeNull();
    view.rerender(<FollowButton userId="c" />);
    expect(screen.queryByRole('button')).toBeNull();
    await flush();
    expect(screen.getByRole('button', { name: 'Follow' })).not.toBeNull();
  });

  it('follows the session without a remount', async () => {
    db.session = null;
    render(<FollowButton userId="b" />);
    await flush();
    expect(screen.queryByRole('button')).toBeNull();
    db.session = 'a';
    await act(async () => setSession('a'));
    await flush();
    expect(screen.getByRole('button', { name: 'Follow' })).not.toBeNull();
    db.session = null;
    await act(async () => clearSession());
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

  it('shows name, counts and the items in the order returned', async () => {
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

  it('preserves the order listProfileItems returns', async () => {
    const [first, second] = db.items.b;
    db.items.b = [second, first];
    mount('b');
    await flush();
    expect(
      screen.getAllByRole('article').map(c => c.getAttribute('data-postid')),
    ).toEqual(['p1', 'p2']);
  });

  it('shows nothing of the previous user after a param change', async () => {
    db.users.push(user('c', 'Cy', 'Dee'));
    db.items.c = [{ post: post('p9', 'c', 1), at: 1 }];
    render(
      <MemoryRouter initialEntries={['/user/c']}>
        <Link to="/user/b">go b</Link>
        <Routes>
          <Route path="/user/:userId" element={<Profile />} />
        </Routes>
      </MemoryRouter>,
    );
    await flush();
    expect(screen.getByRole('heading', { name: 'Cy Dee' })).not.toBeNull();
    let release: () => void = () => undefined;
    db.hold = new Promise<void>(resolve => {
      release = () => resolve();
    });
    fireEvent.click(screen.getByText('go b'));
    await flush();
    expect(screen.queryByText('Cy Dee')).toBeNull();
    expect(screen.queryByText('0 followers')).toBeNull();
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    release();
    await flush();
    expect(screen.getByRole('heading', { name: 'Bob Stone' })).not.toBeNull();
    expect(screen.getAllByRole('article')).toHaveLength(2);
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
