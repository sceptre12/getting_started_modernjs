import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from '@modern-js/runtime/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearSession, getSessionUserId, setSession } from '@funglr/shared';

import Layout from '../routes/layout';
import CatchAll from '../routes/$';

const loadRemote = vi.hoisted(() => vi.fn());
vi.mock('@module-federation/enhanced/runtime', () => ({ loadRemote }));

loadRemote.mockImplementation(async (id: string) => ({
  default: () => <p>{`loaded ${id}`}</p>,
}));

const FOOTER = '© Copyright 2058, Funglr Corporation';

function renderShell(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="*" element={<CatchAll />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

const linkNames = () =>
  screen.getAllByRole('link').map(link => link.textContent);

describe('shell layout nav state', () => {
  afterEach(cleanup);
  beforeEach(() => {
    clearSession();
  });

  it('logged out: brand to /home, five links and the footer', async () => {
    renderShell('/home');
    expect(linkNames()).toEqual([
      'Funglr',
      'Home',
      'About',
      'Contact',
      'SignUp',
      'Login',
    ]);
    expect(screen.getByText('Funglr').closest('a')?.getAttribute('href')).toBe(
      '/home',
    );
    expect(screen.getByText(FOOTER)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Log Out' })).toBeNull();
    await screen.findByText('loaded mfe_entry/Home');
  });

  it('logged in: profile, dashboard, people and Log Out, no footer', async () => {
    setSession('u1');
    renderShell('/dashboard');
    expect(linkNames()).toEqual([
      'Funglr',
      'Profile page',
      'User Dashboard',
      'People',
    ]);
    expect(
      screen.getByText('Profile page').closest('a')?.getAttribute('href'),
    ).toBe('/user/u1');
    expect(screen.getByRole('button', { name: 'Log Out' })).toBeTruthy();
    expect(screen.queryByText(FOOTER)).toBeNull();
    await screen.findByText('loaded mfe_feed/Dashboard');
  });

  it('the nav follows a session event', async () => {
    renderShell('/home');
    await screen.findByText('loaded mfe_entry/Home');
    act(() => {
      setSession('u2');
    });
    expect(screen.getByRole('button', { name: 'Log Out' })).toBeTruthy();
    expect(screen.queryByText(FOOTER)).toBeNull();
  });

  it('Log Out clears the session and goes to /home', async () => {
    setSession('u1');
    renderShell('/people');
    await screen.findByText('loaded mfe_profiles/People');
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Log Out' }));
    });
    expect(getSessionUserId()).toBeNull();
    expect(await screen.findByText('loaded mfe_entry/Home')).toBeTruthy();
    expect(screen.getByText(FOOTER)).toBeTruthy();
  });
});
