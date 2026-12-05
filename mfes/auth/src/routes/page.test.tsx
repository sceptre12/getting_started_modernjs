import { getSession, listUsers } from '@funglr/shared';
import { MemoryRouter } from '@modern-js/runtime/router';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import Page from './page';

describe('auth standalone index page', () => {
  it('Start demo session seeds the demo user and sets the session', async () => {
    render(
      <MemoryRouter>
        <Page />
      </MemoryRouter>,
    );
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Start demo session' }));
    await waitFor(() => expect(getSession()).not.toBeNull());
    const users = await listUsers();
    expect(users).toHaveLength(1);
    expect(getSession()?.userId).toBe(users[0].id);
  });
});
