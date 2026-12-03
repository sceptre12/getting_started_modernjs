import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import PostCard from './PostCard';
import PostPage from './PostPage';

describe('mfe_posts exposed modules', () => {
  it('renders mfe_posts/PostCard', () => {
    const { container } = render(<PostCard postId="p1" />);
    expect(
      container.querySelector('[data-remote="mfe_posts/PostCard"]'),
    ).not.toBeNull();
  });

  it('renders mfe_posts/PostPage', () => {
    const { container } = render(<PostPage />);
    expect(
      container.querySelector('[data-remote="mfe_posts/PostPage"]'),
    ).not.toBeNull();
  });
});
