import { setFollow, setReblog } from '@funglr/shared';
import { render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import App from './App';
import { makeTextPost, makeUser, signInAs } from './testData';

// Both remotes are mocked at their boundary modules.
vi.mock('./ComposeBarRemote', async () => {
  const { createElement } = await import('react');
  return {
    default: () =>
      createElement('section', { 'aria-label': 'Compose' }, 'compose-remote'),
  };
});

vi.mock('./PostCardRemote', async () => {
  const { createElement } = await import('react');
  return {
    default: (props: { postId: string; rebloggedByUserId?: string }) =>
      createElement(
        'article',
        {
          'data-testid': 'card',
          'data-item': props.rebloggedByUserId
            ? `reblog:${props.postId}:${props.rebloggedByUserId}`
            : `post:${props.postId}`,
        },
        props.rebloggedByUserId
          ? `Reblogged by ${props.rebloggedByUserId}`
          : 'plain',
      ),
  };
});

const EMPTY = 'Nothing here yet. Follow someone or write a post.';

function shownItems(): string[] {
  return screen
    .getAllByTestId('card')
    .map(card => card.getAttribute('data-item') ?? '');
}

afterEach(() => vi.restoreAllMocks());

describe('feed App', () => {
  it('renders nothing when there is no session', () => {
    const { container } = render(<App />);
    expect(
      screen.queryByText('Start a demo session from the index page'),
    ).toBeNull();
    expect(container.innerHTML).toBe('');
    expect(screen.queryByTestId('card')).toBeNull();
  });

  it('shows the compose bar and the empty message for an empty feed', async () => {
    await signInAs('Ada');
    render(<App />);
    expect(screen.getByRole('region', { name: 'Compose' })).toBeTruthy();
    expect(await screen.findByText(EMPTY)).toBeTruthy();
    expect(screen.queryByTestId('card')).toBeNull();
  });

  it('lists own posts and followed users posts, not strangers', async () => {
    const me = await signInAs('Ada');
    const friend = await makeUser('Bob');
    const stranger = await makeUser('Cy');
    const mine = await makeTextPost(me, 'mine');
    const theirs = await makeTextPost(friend, 'theirs');
    await makeTextPost(stranger, 'unseen');
    await setFollow(me.id, friend.id, true);
    render(<App />);
    await waitFor(() => expect(screen.queryByText(EMPTY)).toBeNull());
    expect((await screen.findAllByTestId('card')).length).toBe(2);
    expect(shownItems().sort()).toEqual(
      [`post:${mine.id}`, `post:${theirs.id}`].sort(),
    );
    expect(screen.queryByText(EMPTY)).toBeNull();
  });

  it('marks a reblog item and passes rebloggedByUserId to the card', async () => {
    const me = await signInAs('Ada');
    const author = await makeUser('Bob');
    const post = await makeTextPost(author, 'orig');
    await setReblog(post.id, me.id, true);
    render(<App />);
    const card = await screen.findByTestId('card');
    expect(card.getAttribute('data-item')).toBe(`reblog:${post.id}:${me.id}`);
    expect(within(card).getByText(`Reblogged by ${me.id}`)).toBeTruthy();
  });

  it('orders by at descending and breaks ties by item id descending', async () => {
    const me = await signInAs('Ada');
    const other = await makeUser('Bob');
    const now = vi.spyOn(Date, 'now');
    now.mockReturnValue(1000);
    const own1 = await makeTextPost(me, 'o1');
    const own2 = await makeTextPost(me, 'o2');
    const otherPost = await makeTextPost(other, 'x');
    await setReblog(otherPost.id, me.id, true);
    now.mockReturnValue(500);
    const older = await makeTextPost(me, 'old');
    const tied = [
      `post:${own1.id}`,
      `post:${own2.id}`,
      `reblog:${otherPost.id}:${me.id}`,
    ];
    const expected = [...tied.sort().reverse(), `post:${older.id}`];
    render(<App />);
    await waitFor(() =>
      expect(screen.queryAllByTestId('card')).toHaveLength(4),
    );
    const actual = shownItems();
    expect(
      actual,
      `tie order expected [${expected.join(', ')}] but got [${actual.join(
        ', ',
      )}]`,
    ).toEqual(expected);
  });

  it('removes a user items at once on unfollow and adds new ones live', async () => {
    const me = await signInAs('Ada');
    const friend = await makeUser('Bob');
    const theirs = await makeTextPost(friend, 'theirs');
    await setFollow(me.id, friend.id, true);
    render(<App />);
    await screen.findByTestId('card');
    expect(shownItems()).toEqual([`post:${theirs.id}`]);

    const fresh = await makeTextPost(me, 'fresh');
    await waitFor(() => expect(shownItems()).toContain(`post:${fresh.id}`));

    await setFollow(me.id, friend.id, false);
    await waitFor(() => expect(shownItems()).toEqual([`post:${fresh.id}`]));
  });

  it('shows a newly created reblog live, without a reload', async () => {
    const me = await signInAs('Ada');
    const author = await makeUser('Bob');
    const post = await makeTextPost(author, 'orig');
    render(<App />);
    expect(await screen.findByText(EMPTY)).toBeTruthy();

    await setReblog(post.id, me.id, true);
    const expected = `reblog:${post.id}:${me.id}`;
    await waitFor(() =>
      expect(
        screen.queryAllByTestId('card').map(c => c.getAttribute('data-item')),
        `reblog item ${expected} not shown live`,
      ).toContain(expected),
    );
  });

  it('shows a newly created follow live, without a reload', async () => {
    const me = await signInAs('Ada');
    const friend = await makeUser('Bob');
    const theirs = await makeTextPost(friend, 'theirs');
    render(<App />);
    expect(await screen.findByText(EMPTY)).toBeTruthy();

    await setFollow(me.id, friend.id, true);
    const expected = `post:${theirs.id}`;
    await waitFor(() =>
      expect(
        screen.queryAllByTestId('card').map(c => c.getAttribute('data-item')),
        `post ${expected} of newly followed ${friend.id} not shown live`,
      ).toContain(expected),
    );
  });
});
