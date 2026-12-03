import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import PeoplePage from '../src/exposed/PeoplePage';

// Placeholder from the foundation: the people unit replaces it with real tests.
describe('funglr_people/PeoplePage stub', () => {
  it('renders its heading inside the router', () => {
    render(
      <MemoryRouter initialEntries={['/somewhere']}>
        <PeoplePage />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', { name: 'funglr_people/PeoplePage (stub)' }),
    ).toBeTruthy();
    expect(screen.getByText('stub at /somewhere')).toBeTruthy();
  });
});
