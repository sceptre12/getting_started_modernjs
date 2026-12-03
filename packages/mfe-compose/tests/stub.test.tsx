import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import ComposeBar from '../src/exposed/ComposeBar';

// Placeholder from the foundation: the compose unit replaces it with real tests.
describe('funglr_compose/ComposeBar stub', () => {
  it('renders its heading inside the router', () => {
    render(
      <MemoryRouter initialEntries={['/somewhere']}>
        <ComposeBar />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', { name: 'funglr_compose/ComposeBar (stub)' }),
    ).toBeTruthy();
    expect(screen.getByText('stub at /somewhere')).toBeTruthy();
  });
});
