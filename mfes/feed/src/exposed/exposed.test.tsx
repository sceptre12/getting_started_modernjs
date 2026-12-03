import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FeedItem, Post } from '@funglr/shared';
import Dashboard from './Dashboard';

const feeds = vi.hoisted(() => ({ items: [] as unknown[] }));

vi.mock('mfe_compose/ComposeBar', () => ({
  default: () => <div data-testid="compose-bar">compose</div>,
}));
vi.mock('mfe_posts/PostCard', () => ({
  default: (props: { postId: string; rebloggedBy?: string }) => (
    <article data-testid="card" data-rebloggedby={props.rebloggedBy ?? ''}>
      {props.postId}
    </article>
  ),
}));
vi.mock('@funglr/shared', async importOriginal => {
  const actual = await importOriginal<typeof import('@funglr/shared')>();
  return {
    ...actual,
    getSessionUserId: () => 'me',
    listFeed: async () => feeds.items,
  };
});

const item = (id: string, at: number, rebloggedBy?: string): FeedItem => ({
  post: { id } as Post,
  at,
  rebloggedBy,
});

describe('mfe_feed/Dashboard', () => {
  afterEach(cleanup);
  beforeEach(() => {
    feeds.items = [];
  });

  it('renders the remote marker and mounts ComposeBar above the feed', async () => {
    const { container } = render(<Dashboard />);
    expect(
      container.querySelector('[data-remote="mfe_feed/Dashboard"]'),
    ).not.toBeNull();
    expect(await screen.findByTestId('compose-bar')).toBeTruthy();
  });

  it('shows a short empty message when there is nothing to show', async () => {
    render(<Dashboard />);
    expect(await screen.findByText(/nothing here yet/i)).toBeTruthy();
    expect(screen.queryAllByTestId('card')).toHaveLength(0);
  });

  it('renders one PostCard per item in feed order, passing rebloggedBy for reblogs', async () => {
    feeds.items = [item('p2', 3, 'u9'), item('p1', 2)];
    render(<Dashboard />);
    const cards = await screen.findAllByTestId('card');
    expect(cards.map(c => c.textContent)).toEqual(['p2', 'p1']);
    expect(cards[0].getAttribute('data-rebloggedby')).toBe('u9');
    expect(cards[1].getAttribute('data-rebloggedby')).toBe('');
    expect(screen.queryByText(/nothing here yet/i)).toBeNull();
  });

  it('re-renders at once when a store changes (behaviour 35)', async () => {
    const { emitChange } = await import('@funglr/shared');
    render(<Dashboard />);
    await screen.findByText(/nothing here yet/i);
    feeds.items = [item('p5', 9)];
    act(() => {
      emitChange({ store: 'posts', op: 'put', id: 'p5' });
    });
    await waitFor(() => expect(screen.getAllByTestId('card')).toHaveLength(1));
    feeds.items = [];
    act(() => {
      emitChange({ store: 'follows', op: 'delete', id: 'me:u2' });
    });
    await waitFor(() =>
      expect(screen.queryAllByTestId('card')).toHaveLength(0),
    );
  });
});
