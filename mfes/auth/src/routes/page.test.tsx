import { getSession, listUsers } from '@funglr/shared';
import { MemoryRouter } from '@modern-js/runtime/router';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import App from '../App';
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

// MF-5 no-session behaviour: a standalone origin starts with empty storage,
// and no auth path needs a session, so each one renders with none.
describe('auth standalone with no session', () => {
  it('the index page links to /signup and /login and offers the demo button', () => {
    expect(getSession()).toBeNull();
    render(
      <MemoryRouter>
        <Page />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('link', { name: '/signup' }).getAttribute('href'),
    ).toBe('/signup');
    expect(
      screen.getByRole('link', { name: '/login' }).getAttribute('href'),
    ).toBe('/login');
    expect(
      screen.getByRole('button', { name: 'Start demo session' }),
    ).toBeTruthy();
    expect(getSession()).toBeNull();
  });

  it.each([
    ['/signup', 'Sign up'],
    ['/login', 'Log in'],
  ])('%s renders its form with no session', (path, heading) => {
    expect(getSession()).toBeNull();
    render(
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: heading })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Submit' })).toBeTruthy();
    expect(getSession()).toBeNull();
  });
});
