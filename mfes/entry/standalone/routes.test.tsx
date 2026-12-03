import { render, screen } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import { describe, expect, it } from 'vitest';
import { StandaloneRoutes } from './routes';

describe('mfe_entry standalone host', () => {
  it('mounts Home at /home', () => {
    render(
      <MemoryRouter initialEntries={['/home']}>
        <StandaloneRoutes />
      </MemoryRouter>,
    );
    expect(screen.getByText(/mfe_entry\/Home/)).toBeTruthy();
  });
});
