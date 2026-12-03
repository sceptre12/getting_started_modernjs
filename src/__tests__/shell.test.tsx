import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import {
  MemoryRouter,
  RouterProvider,
  Route,
  Routes,
  createMemoryRouter,
} from '@modern-js/runtime/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearSession, getSessionUserId, setSession } from '@funglr/shared';

import Layout from '../routes/layout';
import CatchAll from '../routes/$';
import Root from '../routes/page';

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

/** The shell as Modern.js file routing builds it: layout with the root route and the splat route, on a data router. */
function renderDataShell(path: string) {
  const router = createMemoryRouter(
    [
      {
        element: <Layout />,
        children: [
          { index: true, element: <Root /> },
          { path: '*', element: <CatchAll /> },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);
  return router;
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
    fireEvent.click(screen.getByRole('button', { name: 'Log Out' }));
    expect(getSessionUserId()).toBeNull();
    expect(await screen.findByText('loaded mfe_entry/Home')).toBeTruthy();
    expect(screen.getByText(FOOTER)).toBeTruthy();
  });

  it('Log Out lands on /home on a data router, whatever commits first', async () => {
    setSession('u1');
    const router = renderDataShell('/people');
    await screen.findByText('loaded mfe_profiles/People');
    fireEvent.click(screen.getByRole('button', { name: 'Log Out' }));
    expect(await screen.findByText('loaded mfe_entry/Home')).toBeTruthy();
    expect(getSessionUserId()).toBeNull();
    expect(router.state.location.pathname).toBe('/home');
    expect(screen.getByText(FOOTER)).toBeTruthy();
  });

  it('a log out elsewhere (not the nav) still goes to /login on a data router', async () => {
    setSession('u1');
    const router = renderDataShell('/people');
    await screen.findByText('loaded mfe_profiles/People');
    act(() => {
      clearSession();
    });
    expect(await screen.findByText('loaded mfe_entry/Login')).toBeTruthy();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('the root route / redirects to /home on a data router', async () => {
    const router = renderDataShell('/');
    expect(await screen.findByText('loaded mfe_entry/Home')).toBeTruthy();
    expect(router.state.location.pathname).toBe('/home');
  });

  it('an unknown path still redirects to /home on a data router', async () => {
    const router = renderDataShell('/no-such-page');
    expect(await screen.findByText('loaded mfe_entry/Home')).toBeTruthy();
    expect(router.state.location.pathname).toBe('/home');
  });

  it('the Profile page link encodes the session user id', () => {
    setSession('a/b c');
    renderShell('/home');
    expect(
      screen.getByText('Profile page').closest('a')?.getAttribute('href'),
    ).toBe('/user/a%2Fb%20c');
  });
});
