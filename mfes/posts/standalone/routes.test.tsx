import { render } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import { describe, expect, it } from 'vitest';
import { StandaloneRoutes } from './routes';

function mountAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <StandaloneRoutes />
    </MemoryRouter>,
  );
}

describe('mfe_posts standalone host', () => {
  it.each([['/post/abc', '[data-remote="mfe_posts/PostPage"]']])(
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
