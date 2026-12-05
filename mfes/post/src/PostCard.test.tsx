import { render, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getNotes, getPost, setLike, setReblog } from '@funglr/shared';

import PostCard from './PostCard';
import {
  makeAudioPost,
  makeImagePost,
  makeTextPost,
  makeUser,
  signIn,
} from './testData';

// The comments remote is mocked at the boundary module.
vi.mock('./CommentsRemote', async () => {
  const { createElement } = await import('react');
  return {
    default: (props: { postId: string; expanded?: boolean }) =>
      createElement('div', {
        'data-testid': 'comments-remote',
        'data-post': props.postId,
        'data-expanded': String(Boolean(props.expanded)),
      }),
  };
});

const pressed = (element: HTMLElement) => element.getAttribute('aria-pressed');

beforeEach(() => {
  window.URL.createObjectURL = vi.fn(() => 'blob:test');
  window.URL.revokeObjectURL = vi.fn();
});

describe('PostCard', () => {
  it('renders an article with a level-2 title heading, source, notes and actions', async () => {
    const author = await makeUser('Ada');
    const viewer = await makeUser('Bob');
    const post = await makeTextPost(author);
    signIn(viewer);
    render(<PostCard postId={post.id} />);

    const article = await screen.findByRole('article', {
      name: 'Hello title',
    });
    expect(
      within(article).getByRole('heading', { level: 2, name: 'Hello title' }),
    ).toBeTruthy();
    expect(within(article).getByText('A subject')).toBeTruthy();
    expect(within(article).getByText('Some body text')).toBeTruthy();
    expect(within(article).getByText('Source Ada Tester')).toBeTruthy();
    expect(within(article).getByText('0 notes')).toBeTruthy();
    expect(pressed(within(article).getByRole('button', { name: 'Like' }))).toBe(
      'false',
    );
    expect(
      pressed(within(article).getByRole('button', { name: 'Reblog' })),
    ).toBe('false');
    expect(
      within(article).queryByRole('button', { name: 'Delete post' }),
    ).toBeNull();
    const comments = screen.getByTestId('comments-remote');
    expect(comments.getAttribute('data-post')).toBe(post.id);
    expect(comments.getAttribute('data-expanded')).toBe('false');
  });

  it('passes expanded to the comments remote', async () => {
    const author = await makeUser('Ada');
    const post = await makeTextPost(author);
    signIn(author);
    render(<PostCard postId={post.id} expanded />);
    const comments = await screen.findByTestId('comments-remote');
    expect(comments.getAttribute('data-expanded')).toBe('true');
  });

  it('renders an img element for an image post', async () => {
    const author = await makeUser('Ada');
    const post = await makeImagePost(author);
    signIn(author);
    render(<PostCard postId={post.id} />);
    const article = await screen.findByRole('article');
    expect(within(article).getByRole('img')).toBeTruthy();
  });

  it('renders an audio element with controls for an audio post', async () => {
    const author = await makeUser('Ada');
    const post = await makeAudioPost(author);
    signIn(author);
    render(<PostCard postId={post.id} />);
    const article = await screen.findByRole('article');
    const audio = article.querySelector('audio');
    expect(audio).not.toBeNull();
    expect(audio?.hasAttribute('controls')).toBe(true);
  });

  it('shows Delete post and no Reblog on the own post, and deletes it', async () => {
    const author = await makeUser('Ada');
    const post = await makeTextPost(author);
    signIn(author);
    render(<PostCard postId={post.id} />);
    await screen.findByRole('article');
    expect(screen.queryByRole('button', { name: 'Reblog' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Delete post' }));
    await waitFor(() => expect(screen.queryByRole('article')).toBeNull());
    expect(await getPost(post.id)).toBeUndefined();
  });

  it('toggles Like and updates the notes count at once', async () => {
    const author = await makeUser('Ada');
    const viewer = await makeUser('Bob');
    const post = await makeTextPost(author);
    signIn(viewer);
    render(<PostCard postId={post.id} />);
    const like = await screen.findByRole('button', { name: 'Like' });
    await userEvent.click(like);
    await waitFor(() => expect(pressed(like)).toBe('true'));
    expect(await screen.findByText('1 notes')).toBeTruthy();
    await userEvent.click(like);
    await waitFor(() => expect(pressed(like)).toBe('false'));
    expect(await screen.findByText('0 notes')).toBeTruthy();
  });

  it('toggles Reblog and counts likes plus reblogs as notes', async () => {
    const author = await makeUser('Ada');
    const viewer = await makeUser('Bob');
    const other = await makeUser('Cy');
    const post = await makeTextPost(author);
    await setLike(post.id, other.id, true);
    signIn(viewer);
    render(<PostCard postId={post.id} />);
    const reblog = await screen.findByRole('button', { name: 'Reblog' });
    expect(await screen.findByText('1 notes')).toBeTruthy();
    await userEvent.click(reblog);
    await waitFor(() => expect(pressed(reblog)).toBe('true'));
    expect(await screen.findByText('2 notes')).toBeTruthy();
    expect(await getNotes(post.id)).toBe(2);
  });

  it('updates the notes count when another unit writes', async () => {
    const author = await makeUser('Ada');
    const viewer = await makeUser('Bob');
    const post = await makeTextPost(author);
    signIn(viewer);
    render(<PostCard postId={post.id} />);
    expect(await screen.findByText('0 notes')).toBeTruthy();
    await setReblog(post.id, viewer.id, true);
    expect(await screen.findByText('1 notes')).toBeTruthy();
  });

  it('keeps a reblogged card credited to the original author', async () => {
    const author = await makeUser('Ada');
    const reblogger = await makeUser('Bob');
    const post = await makeTextPost(author);
    await setReblog(post.id, reblogger.id, true);
    signIn(reblogger);
    render(<PostCard postId={post.id} rebloggedByUserId={reblogger.id} />);
    const article = await screen.findByRole('article');
    expect(within(article).getByText('Reblogged by Bob Tester')).toBeTruthy();
    expect(within(article).getByText('Source Ada Tester')).toBeTruthy();
    expect(within(article).queryByText('Source Bob Tester')).toBeNull();
  });
});
