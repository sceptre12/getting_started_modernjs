import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import PostList from '../src/exposed/PostList';

// Placeholder from the foundation: the posts unit replaces it with real tests.
describe('funglr_posts/PostList stub', () => {
  it('renders its heading inside the router', () => {
    render(
      <MemoryRouter initialEntries={['/somewhere']}>
        <PostList items={[]} />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', { name: 'funglr_posts/PostList (stub)' }),
    ).toBeTruthy();
    expect(screen.getByText('stub at /somewhere')).toBeTruthy();
  });
});
