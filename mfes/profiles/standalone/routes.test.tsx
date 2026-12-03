import { render } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import { describe, expect, it, vi } from 'vitest';

import { StandaloneRoutes } from './routes';

vi.mock('../src/exposed/Profile', () => ({
  default: () => <p data-testid="profile">profile</p>,
}));
vi.mock('../src/exposed/People', () => ({
  default: () => <p data-testid="people">people</p>,
}));

function mountAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <StandaloneRoutes />
    </MemoryRouter>,
  );
}

describe('mfe_profiles standalone host', () => {
  it.each([
    ['/user/abc', 'profile'],
    ['/people', 'people'],
  ])('mounts the route at %s', (path, id) => {
    const { queryByTestId } = mountAt(path);
    expect(queryByTestId(id)).not.toBeNull();
  });

  it('renders nothing for an unknown path', () => {
    const { container } = mountAt('/no-such-route');
    expect(container.textContent).toBe('');
  });
});
