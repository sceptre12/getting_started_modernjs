import { render, screen } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import { describe, expect, it } from 'vitest';
import { StandaloneRoutes } from './routes';

describe('mfe_compose standalone host', () => {
  it('mounts ComposeText at /compose/text', () => {
    render(
      <MemoryRouter initialEntries={['/compose/text']}>
        <StandaloneRoutes />
      </MemoryRouter>,
    );
    expect(screen.getByText(/mfe_compose\/ComposeText/)).toBeTruthy();
  });
});
