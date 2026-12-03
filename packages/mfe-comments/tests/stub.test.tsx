import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import CommentThread from '../src/exposed/CommentThread';

// Placeholder from the foundation: the comments unit replaces it with real tests.
describe('funglr_comments/CommentThread stub', () => {
  it('renders its heading inside the router', () => {
    render(
      <MemoryRouter initialEntries={['/somewhere']}>
        <CommentThread postId="p1" postAuthorId="u1" />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', {
        name: 'funglr_comments/CommentThread (stub)',
      }),
    ).toBeTruthy();
    expect(screen.getByText('stub at /somewhere')).toBeTruthy();
  });
});
