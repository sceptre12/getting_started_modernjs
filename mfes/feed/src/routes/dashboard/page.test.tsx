import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeTextPost, signInAs } from '../../testData';

import Page from './page';

// Both remotes are mocked at their boundary modules.
vi.mock('../../ComposeBarRemote', async () => {
  const { createElement } = await import('react');
  return {
    default: () =>
      createElement('section', { 'aria-label': 'Compose' }, 'compose-remote'),
  };
});

vi.mock('../../PostCardRemote', async () => {
  const { createElement } = await import('react');
  return {
    default: (props: { postId: string }) =>
      createElement('article', { 'data-testid': 'card' }, props.postId),
  };
});

const DEMO = 'Start a demo session from the index page';

describe('standalone dashboard page', () => {
  it('shows the demo text when there is no session', () => {
    render(<Page />);
    expect(screen.getByText(DEMO)).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Feed' })).toBeNull();
  });

  it('renders the feed when there is a session', async () => {
    const me = await signInAs('Ada');
    const mine = await makeTextPost(me, 'mine');
    render(<Page />);
    expect(await screen.findByRole('region', { name: 'Feed' })).toBeTruthy();
    expect(
      (await screen.findByTestId('card')).textContent,
      `own post ${mine.id} not shown`,
    ).toBe(mine.id);
    expect(screen.queryByText(DEMO)).toBeNull();
  });
});
