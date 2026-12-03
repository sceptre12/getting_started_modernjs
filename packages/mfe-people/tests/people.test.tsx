import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from '@modern-js/runtime/router';
import {
  closeDb,
  endSession,
  followId,
  getAllByIndex,
  put,
  reblogId,
  startSession,
  type Post,
  type Reblog,
  type User,
} from '@funglr/contract';
import PeoplePage from '../src/exposed/PeoplePage';
import ProfilePage from '../src/exposed/ProfilePage';
import { followCounts, profileItems, toggleFollow } from '../src/lib/people';

const user = (id: string, firstName: string, lastName: string): User => ({
  id,
  firstName,
  lastName,
  email: `${id}@t.f`,
  salt: 's',
  passwordHash: 'h',
  createdAt: 1,
});
const post = (id: string, authorId: string, createdAt: number): Post => ({
  id,
  authorId,
  kind: 'text',
  title: id,
  subject: 's',
  body: 'b',
  createdAt,
});
const reblog = (postId: string, userId: string, createdAt: number): Reblog => ({
  id: reblogId(postId, userId),
  postId,
  userId,
  createdAt,
});

async function seed() {
  await put('users', user('a', 'Ada', 'Lovelace'));
  await put('users', user('b', 'Ben', 'Okafor'));
  await put('users', user('c', 'Cleo', 'Ruiz'));
}

beforeEach(async () => {
  endSession();
  await seed();
});

afterEach(async () => {
  cleanup();
  await closeDb();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase('funglr');
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
  endSession();
});

function renderProfile(userId: string) {
  return render(
    <MemoryRouter initialEntries={[`/user/${userId}`]}>
      <Routes>
        <Route path="/user/:userId" element={<ProfilePage />} />
        <Route path="/people" element={<PeoplePage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('30 profile', () => {
  it('shows the full name and follower/following counts', async () => {
    await put('follows', {
      id: followId('b', 'a'),
      followerId: 'b',
      followeeId: 'a',
      createdAt: 1,
    });
    await put('follows', {
      id: followId('c', 'a'),
      followerId: 'c',
      followeeId: 'a',
      createdAt: 2,
    });
    await put('follows', {
      id: followId('a', 'b'),
      followerId: 'a',
      followeeId: 'b',
      createdAt: 3,
    });
    renderProfile('a');
    expect(
      await screen.findByRole('heading', { name: 'Ada Lovelace' }),
    ).toBeTruthy();
    await screen.findByText('2 followers');
    expect(screen.getByText('1 following')).toBeTruthy();
    expect(await followCounts('a')).toEqual({ followers: 2, following: 1 });
  });

  it('lists own posts and own reblogs newest first, not others plain posts', async () => {
    await put('posts', post('own-old', 'a', 10));
    await put('posts', post('own-new', 'a', 30));
    await put('posts', post('other', 'b', 5));
    await put('posts', post('other-unreblogged', 'b', 50));
    await put('reblogs', reblog('other', 'a', 20));
    const items = await profileItems('a');
    expect(
      items.map(i => [i.post.id, i.rebloggedBy?.id ?? null, i.at]),
    ).toEqual([
      ['own-new', null, 30],
      ['other', 'a', 20],
      ['own-old', null, 10],
    ]);
    expect(items[1].post.authorId).toBe('b');
  });

  it('leaves out a reblog whose post was deleted', async () => {
    await put('reblogs', reblog('gone', 'a', 20));
    expect(await profileItems('a')).toEqual([]);
  });

  it('shows "User not found" for an unknown id', async () => {
    renderProfile('nobody');
    expect(await screen.findByText('User not found')).toBeTruthy();
  });
});

describe('31 follow and unfollow', () => {
  it('toggles in the store and never follows yourself', async () => {
    expect(await toggleFollow('a', 'b')).toBe(true);
    expect(await getAllByIndex('follows', 'followerId', 'a')).toHaveLength(1);
    expect(await toggleFollow('a', 'b')).toBe(false);
    expect(await getAllByIndex('follows', 'followerId', 'a')).toHaveLength(0);
    expect(await toggleFollow('a', 'a')).toBe(false);
    expect(await getAllByIndex('follows', 'followerId', 'a')).toHaveLength(0);
  });

  it('has no Follow button on your own profile', async () => {
    startSession('a');
    renderProfile('a');
    await screen.findByRole('heading', { name: 'Ada Lovelace' });
    expect(screen.queryByRole('button', { name: /follow/i })).toBeNull();
  });

  it('toggles the button and updates counts at once', async () => {
    startSession('a');
    renderProfile('b');
    await screen.findByText('0 followers');
    fireEvent.click(await screen.findByRole('button', { name: 'Follow' }));
    await screen.findByRole('button', { name: 'Unfollow' });
    await screen.findByText('1 followers');
    fireEvent.click(screen.getByRole('button', { name: 'Unfollow' }));
    await screen.findByRole('button', { name: 'Follow' });
    await screen.findByText('0 followers');
  });
});

describe('32 people list', () => {
  it('lists every other user, linking to profiles, with Follow/Unfollow', async () => {
    startSession('a');
    await put('follows', {
      id: followId('a', 'c'),
      followerId: 'a',
      followeeId: 'c',
      createdAt: 1,
    });
    render(
      <MemoryRouter initialEntries={['/people']}>
        <PeoplePage />
      </MemoryRouter>,
    );
    const ben = (
      await screen.findByRole('link', { name: 'Ben Okafor' })
    ).closest('li') as HTMLElement;
    const cleo = screen
      .getByRole('link', { name: 'Cleo Ruiz' })
      .closest('li') as HTMLElement;
    expect(screen.queryByRole('link', { name: 'Ada Lovelace' })).toBeNull();
    expect(
      screen.getByRole('link', { name: 'Ben Okafor' }).getAttribute('href'),
    ).toBe('/user/b');
    await within(ben).findByRole('button', { name: 'Follow' });
    await within(cleo).findByRole('button', { name: 'Unfollow' });
    fireEvent.click(within(ben).getByRole('button', { name: 'Follow' }));
    await within(ben).findByRole('button', { name: 'Unfollow' });
    await waitFor(async () =>
      expect(await getAllByIndex('follows', 'followerId', 'a')).toHaveLength(2),
    );
  });

  it('asks to sign in when there is no session', async () => {
    render(
      <MemoryRouter>
        <PeoplePage />
      </MemoryRouter>,
    );
    expect(await screen.findByText('Sign in required')).toBeTruthy();
  });
});
