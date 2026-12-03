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

describe('mfe_entry standalone host', () => {
  it.each([
    ['/home', '[data-remote="mfe_entry/Home"]'],
    ['/about', '[data-remote="mfe_entry/About"]'],
    ['/contact', '[data-remote="mfe_entry/Contact"]'],
    ['/signup', '[data-remote="mfe_entry/Signup"]'],
    ['/login', '[data-remote="mfe_entry/Login"]'],
    ['/user/abc', '[data-stub="mfe_profiles/Profile"]'],
  ])('mounts the route at %s', (path, selector) => {
    const { container } = mountAt(path);
    expect(container.querySelector(selector)).not.toBeNull();
  });

  it('renders nothing for an unknown path', () => {
    const { container } = mountAt('/no-such-route');
    expect(container.textContent).toBe('');
  });
});
