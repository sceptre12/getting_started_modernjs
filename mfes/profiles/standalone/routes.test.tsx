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

describe('mfe_profiles standalone host', () => {
  it.each([
    ['/user/abc', '[data-remote="mfe_profiles/Profile"]'],
    ['/people', '[data-remote="mfe_profiles/People"]'],
  ])('mounts the route at %s', (path, selector) => {
    const { container } = mountAt(path);
    expect(container.querySelector(selector)).not.toBeNull();
  });

  it('renders nothing for an unknown path', () => {
    const { container } = mountAt('/no-such-route');
    expect(container.textContent).toBe('');
  });
});
