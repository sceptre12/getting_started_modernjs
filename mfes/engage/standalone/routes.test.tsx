import { render, screen } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import { describe, expect, it } from 'vitest';
import { StandaloneRoutes } from './routes';

describe('mfe_engage standalone host', () => {
  it('mounts CommentThread at /', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <StandaloneRoutes />
      </MemoryRouter>,
    );
    expect(screen.getByText(/mfe_engage\/CommentThread/)).toBeTruthy();
  });
});
