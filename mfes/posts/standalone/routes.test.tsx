import { render } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import { describe, expect, it, vi } from 'vitest';
import { StandaloneRoutes } from './routes';

function mountAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <StandaloneRoutes />
    </MemoryRouter>,
  );
}

vi.mock('../src/PostCardView', () => ({
  PostCardView: (p: { postId: string }) => (
    <article data-remote="mfe_posts/PostCard" data-postid={p.postId} />
  ),
}));

describe('mfe_posts standalone host', () => {
  it.each([['/post/abc', '[data-postid="abc"]']])(
    'mounts the route at %s',
    (path, selector) => {
      const { container } = mountAt(path);
      expect(container.querySelector(selector)).not.toBeNull();
    },
  );

  it('renders nothing for an unknown path', () => {
    const { container } = mountAt('/no-such-route');
    expect(container.textContent).toBe('');
  });
});
