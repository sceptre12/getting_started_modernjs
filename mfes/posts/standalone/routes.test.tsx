import { render, screen } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import { describe, expect, it } from 'vitest';
import { StandaloneRoutes } from './routes';

describe('mfe_posts standalone host', () => {
  it('mounts PostPage at /post/abc', () => {
    render(
      <MemoryRouter initialEntries={['/post/abc']}>
        <StandaloneRoutes />
      </MemoryRouter>,
    );
    expect(screen.getByText(/mfe_posts\/PostPage/)).toBeTruthy();
  });
});
