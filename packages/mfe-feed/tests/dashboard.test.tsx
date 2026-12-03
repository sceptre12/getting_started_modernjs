import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import {
  del,
  endSession,
  followId,
  put,
  startSession,
  type Follow,
  type Post,
  type User,
} from '@funglr/contract';
import DashboardPage, { EMPTY_FEED_TEXT } from '../src/exposed/DashboardPage';

const user = (id: string): User => ({
  id,
  firstName: id,
  lastName: 'Test',
  email: `${id}@test.funglr`,
  salt: 's',
  passwordHash: 'h',
  createdAt: 0,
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
const follow = (a: string, b: string): Follow => ({
  id: followId(a, b),
  followerId: a,
  followeeId: b,
  createdAt: 0,
});

const renderDashboard = () =>
  render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardPage />
    </MemoryRouter>,
  );

afterEach(() => {
  cleanup();
  endSession();
});

describe('DashboardPage', () => {
  it('asks to sign in when there is no session', () => {
    renderDashboard();
    expect(screen.getByText('Sign in required')).toBeTruthy();
  });

  it('mounts the compose bar and shows the short empty message (33)', async () => {
    await put('users', user('d-empty'));
    startSession('d-empty');
    renderDashboard();
    expect(await screen.findByText(EMPTY_FEED_TEXT)).toBeTruthy();
    expect(EMPTY_FEED_TEXT).toBe(
      'Your feed is empty. Follow people or write a post.',
    );
    // ComposeBar is a remote: the unit-test stub stands in for it.
    expect(await screen.findByText('remote module stub')).toBeTruthy();
  });

  it('shows items newest first and updates live on post, follow and unfollow (35)', async () => {
    await put('users', user('d-me'));
    await put('users', user('d-pal'));
    await put('posts', post('d-first', 'd-me', 1000));
    startSession('d-me');
    renderDashboard();

    const titles = () =>
      screen.queryAllByRole('listitem').map(li => li.textContent);
    await waitFor(() => expect(titles()).toEqual(['d-first']));

    await act(async () => {
      await put('posts', post('d-pal-post', 'd-pal', 2000));
    });
    // Not followed yet: no change.
    expect(titles()).toEqual(['d-first']);

    await act(async () => {
      await put('follows', follow('d-me', 'd-pal'));
    });
    await waitFor(() => expect(titles()).toEqual(['d-pal-post', 'd-first']));

    await act(async () => {
      await put('posts', post('d-newest', 'd-me', 3000));
    });
    await waitFor(() =>
      expect(titles()).toEqual(['d-newest', 'd-pal-post', 'd-first']),
    );

    await act(async () => {
      await del('follows', followId('d-me', 'd-pal'));
    });
    await waitFor(() => expect(titles()).toEqual(['d-newest', 'd-first']));
  });
});
