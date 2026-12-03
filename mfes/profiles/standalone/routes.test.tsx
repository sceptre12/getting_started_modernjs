import { render, screen } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import { describe, expect, it } from 'vitest';
import { StandaloneRoutes } from './routes';

describe('mfe_profiles standalone host', () => {
  it('mounts Profile at /user/abc', () => {
    render(
      <MemoryRouter initialEntries={['/user/abc']}>
        <StandaloneRoutes />
      </MemoryRouter>,
    );
    expect(screen.getByText(/mfe_profiles\/Profile/)).toBeTruthy();
  });
});
