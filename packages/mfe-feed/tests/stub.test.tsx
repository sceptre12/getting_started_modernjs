import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import DashboardPage from '../src/exposed/DashboardPage';

// Placeholder from the foundation: the feed unit replaces it with real tests.
describe('funglr_feed/DashboardPage stub', () => {
  it('renders its heading and its two remote slots inside the router', async () => {
    render(
      <MemoryRouter initialEntries={['/somewhere']}>
        <DashboardPage />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', { name: 'funglr_feed/DashboardPage (stub)' }),
    ).toBeTruthy();
    expect(screen.getByText('stub at /somewhere')).toBeTruthy();
    expect(await screen.findAllByText('remote module stub')).toHaveLength(2);
  });
});
