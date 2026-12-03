import { render, screen } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import { describe, expect, it } from 'vitest';
import { StandaloneRoutes } from './routes';

describe('mfe_feed standalone host', () => {
  it('mounts Dashboard at /dashboard', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <StandaloneRoutes />
      </MemoryRouter>,
    );
    expect(screen.getByText(/mfe_feed\/Dashboard/)).toBeTruthy();
  });
});
