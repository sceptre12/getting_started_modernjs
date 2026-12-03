import { render, cleanup } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import { describe, expect, it, vi, afterEach } from 'vitest';
import { StandaloneRoutes } from './routes';

afterEach(cleanup);

vi.mock('@funglr/shared', () => ({
  createUser: vi.fn(),
  verifyLogin: vi.fn(),
  setSession: vi.fn(),
  getUser: vi.fn(),
  useStore: () => ({ id: 'abc', firstName: 'Ada', lastName: 'Lovelace' }),
}));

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

  it('the user stub shows First Last', () => {
    const { container } = mountAt('/user/abc');
    expect(container.querySelector('h1')?.textContent).toBe('Ada Lovelace');
  });

  it('renders nothing for an unknown path', () => {
    const { container } = mountAt('/no-such-route');
    expect(container.textContent).toBe('');
  });
});
