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

describe('mfe_feed standalone host', () => {
  it.each([
    ['/dashboard', '[data-remote="mfe_feed/Dashboard"]'],
    ['/user/abc', '[data-stub="mfe_profiles/Profile"]'],
    ['/people', '[data-stub="mfe_profiles/People"]'],
  ])('mounts the route at %s', (path, selector) => {
    const { container } = mountAt(path);
    expect(container.querySelector(selector)).not.toBeNull();
  });

  it('renders nothing for an unknown path', () => {
    const { container } = mountAt('/no-such-route');
    expect(container.textContent).toBe('');
  });
});
