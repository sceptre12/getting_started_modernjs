import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import HomePage from '../src/exposed/HomePage';

// Placeholder from the foundation: the welcome unit replaces it with real tests.
describe('funglr_welcome/HomePage stub', () => {
  it('renders its heading inside the router', () => {
    render(
      <MemoryRouter initialEntries={['/somewhere']}>
        <HomePage />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', { name: 'funglr_welcome/HomePage (stub)' }),
    ).toBeTruthy();
    expect(screen.getByText('stub at /somewhere')).toBeTruthy();
  });
});
