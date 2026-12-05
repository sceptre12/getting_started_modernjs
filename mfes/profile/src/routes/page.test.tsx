import { getSession, listUsers } from '@funglr/shared';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import Page from './page';

describe('standalone index page', () => {
  it('links to /people and names the user path', () => {
    render(<Page />);
    expect(
      screen.getByRole('link', { name: '/people' }).getAttribute('href'),
    ).toBe('/people');
    expect(screen.getByText('Paths: /user/:userId, /people')).toBeTruthy();
  });

  it('Start demo session seeds the demo user and sets the session', async () => {
    render(<Page />);
    expect(getSession()).toBeNull();
    await userEvent.click(
      screen.getByRole('button', { name: 'Start demo session' }),
    );
    await waitFor(() => expect(getSession()).not.toBeNull());
    const users = await listUsers();
    expect(users).toHaveLength(1);
    expect(getSession()?.userId).toBe(users[0].id);
  });
});
