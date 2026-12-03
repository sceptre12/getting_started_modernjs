import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import PostCard from './PostCard';

describe('mfe_posts exposed props passthrough', () => {
  it('PostCard passes postId and rebloggedBy', () => {
    const { container } = render(<PostCard postId="p3" rebloggedBy="u2" />);
    const el = container.querySelector('[data-remote="mfe_posts/PostCard"]');
    expect(el?.getAttribute('data-postid')).toBe('p3');
    expect(el?.getAttribute('data-rebloggedby')).toBe('u2');
  });

  it('PostCard leaves rebloggedBy empty when absent', () => {
    const { container } = render(<PostCard postId="p3" />);
    const el = container.querySelector('[data-remote="mfe_posts/PostCard"]');
    expect(el?.getAttribute('data-rebloggedby')).toBe('');
  });
});
