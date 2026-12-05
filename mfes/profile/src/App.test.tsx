import { createUser, setFollow } from '@funglr/shared';
import { MemoryRouter } from '@modern-js/runtime/router';
import { render, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import App from './App';
import { makeTextPost, makeUser, reblog, signIn } from './testData';

// The post remote is mocked at the boundary module.
vi.mock('./PostCardRemote', async () => {
  const { createElement } = await import('react');
  return {
    default: (props: { postId: string; rebloggedByUserId?: string }) =>
      createElement('div', {
        'data-testid': 'post-card',
        'data-post-id': props.postId,
        'data-reblogged-by': props.rebloggedByUserId ?? '',
      }),
  };
});

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

function cardIds(): string[] {
  return screen
    .getAllByTestId('post-card')
    .map(card => card.getAttribute('data-post-id') ?? '');
}

describe('profile App: /user/:userId', () => {
  it('shows the full name, the counts and the posts and reblogs newest first', async () => {
    const ada = await makeUser('Ada');
    const bob = await makeUser('Bob');
    const first = await makeTextPost(ada, 'First', 1000);
    const bobPost = await makeTextPost(bob, 'Bobs', 1500);
    const second = await makeTextPost(ada, 'Second', 2000);
    await reblog(bobPost, ada, 3000);
    await setFollow(bob.id, ada.id, true);
    signIn(bob);
    renderAt(`/user/${ada.id}`);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Ada Tester' }),
    ).toBeTruthy();
    expect(screen.getByText('1 followers')).toBeTruthy();
    expect(screen.getByText('0 following')).toBeTruthy();
    await waitFor(() => expect(cardIds()).toHaveLength(3));
    expect(cardIds()).toEqual([bobPost.id, second.id, first.id]);
    const cards = screen.getAllByTestId('post-card');
    expect(cards[0].getAttribute('data-reblogged-by')).toBe(ada.id);
    expect(cards[1].getAttribute('data-reblogged-by')).toBe('');
    expect(cards[2].getAttribute('data-reblogged-by')).toBe('');
  });

  it('breaks ties by id descending, as the shared list does', async () => {
    const ada = await makeUser('Ada');
    const one = await makeTextPost(ada, 'One', 5000);
    const two = await makeTextPost(ada, 'Two', 5000);
    const three = await makeTextPost(ada, 'Three', 5000);
    signIn(ada);
    renderAt(`/user/${ada.id}`);
    await waitFor(() => expect(cardIds()).toHaveLength(3));
    const expected = [one.id, two.id, three.id].sort().reverse();
    expect(cardIds()).toEqual(expected);
  });

  it('toggles Follow and Unfollow on another profile, counts updating at once', async () => {
    const ada = await makeUser('Ada');
    const bob = await makeUser('Bob');
    signIn(bob);
    renderAt(`/user/${ada.id}`);
    await userEvent.click(
      await screen.findByRole('button', { name: 'Follow' }),
    );
    expect(await screen.findByText('1 followers')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Follow' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Unfollow' }));
    expect(await screen.findByText('0 followers')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Follow' })).toBeTruthy();
  });

  it('counts the viewer as following on their own side', async () => {
    const ada = await makeUser('Ada');
    const bob = await makeUser('Bob');
    await setFollow(bob.id, ada.id, true);
    signIn(bob);
    renderAt(`/user/${bob.id}`);
    expect(await screen.findByText('1 following')).toBeTruthy();
    expect(screen.getByText('0 followers')).toBeTruthy();
  });

  it('shows no Follow or Unfollow button on the own profile', async () => {
    const ada = await makeUser('Ada');
    signIn(ada);
    renderAt(`/user/${ada.id}`);
    await screen.findByRole('heading', { level: 1, name: 'Ada Tester' });
    expect(screen.queryByRole('button', { name: 'Follow' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Unfollow' })).toBeNull();
  });

  it('shows User not found in place for an unknown id, without echoing it', async () => {
    const ada = await makeUser('Ada');
    signIn(ada);
    const { container } = renderAt(
      `/user/${encodeURIComponent('<b>nope</b>')}`,
    );
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('User not found');
    expect(container.innerHTML).not.toContain('nope');
    expect(screen.queryByTestId('post-card')).toBeNull();
  });

  it('asks for a demo session when none is set', async () => {
    renderAt('/user/u1');
    expect(
      await screen.findByText('Start a demo session from the index page'),
    ).toBeTruthy();
  });

  it('renders nothing on a path it does not serve', () => {
    const { container } = renderAt('/elsewhere');
    expect(container.textContent).toBe('');
  });
});

describe('profile App: /people', () => {
  it('shows No other people yet when the viewer is the only user', async () => {
    const ada = await makeUser('Ada');
    signIn(ada);
    renderAt('/people');
    expect(await screen.findByText('No other people yet')).toBeTruthy();
    expect(screen.queryByRole('listitem')).toBeNull();
  });

  it('lists every other user with a profile link and a Follow or Unfollow button', async () => {
    const ada = await makeUser('Ada');
    const bob = await makeUser('Bob');
    const cy = await makeUser('Cy');
    await setFollow(ada.id, cy.id, true);
    signIn(ada);
    renderAt('/people');

    expect(await screen.findAllByRole('listitem')).toHaveLength(2);
    const bobLink = screen.getByRole('link', { name: 'Bob Tester' });
    expect(bobLink.getAttribute('href')).toBe(`/user/${bob.id}`);
    expect(screen.queryByRole('link', { name: 'Ada Tester' })).toBeNull();
    const bobRow = bobLink.closest('li') as HTMLElement;
    const cyRow = screen
      .getByRole('link', { name: 'Cy Tester' })
      .closest('li') as HTMLElement;
    expect(within(bobRow).getByRole('button', { name: 'Follow' })).toBeTruthy();
    expect(
      within(cyRow).getByRole('button', { name: 'Unfollow' }),
    ).toBeTruthy();

    await userEvent.click(
      within(bobRow).getByRole('button', { name: 'Follow' }),
    );
    expect(
      await within(bobRow).findByRole('button', { name: 'Unfollow' }),
    ).toBeTruthy();
  });

  it('shows a new user row with no reload', async () => {
    const ada = await makeUser('Ada');
    signIn(ada);
    renderAt('/people');
    expect(await screen.findByText('No other people yet')).toBeTruthy();
    await createUser({
      firstName: 'Dee',
      lastName: 'Tester',
      email: 'dee@example.com',
      password: 'secret-password',
    });
    expect(
      await screen.findByRole('link', { name: 'Dee Tester' }),
    ).toBeTruthy();
    expect(screen.queryByText('No other people yet')).toBeNull();
  });

  it('asks for a demo session when none is set', async () => {
    renderAt('/people');
    expect(
      await screen.findByText('Start a demo session from the index page'),
    ).toBeTruthy();
  });
});
