import { act, cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from '@modern-js/runtime/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearSession, setSession } from '@funglr/shared';

import { guardTarget } from '../Guard';
import { AppRoutes } from '../AppRoutes';
import { finishLogOut, startLogOut } from '../logOut';

const loadRemote = vi.hoisted(() => vi.fn());
vi.mock('@module-federation/enhanced/runtime', () => ({ loadRemote }));

loadRemote.mockImplementation(async (id: string) => ({
  default: () => <p>{`loaded ${id}`}</p>,
}));

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="*" element={<AppRoutes />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('guardTarget', () => {
  it('sends a logged-out visitor of a logged-in route to /login', () => {
    expect(guardTarget('logged-in', null)).toBe('/login');
    expect(guardTarget('logged-in', 'u1')).toBeNull();
  });
  it('sends a signed-in visitor of a logged-out route to /dashboard', () => {
    expect(guardTarget('logged-out', 'u1')).toBe('/dashboard');
    expect(guardTarget('logged-out', null)).toBeNull();
  });
  it('lets everyone into an open route', () => {
    expect(guardTarget('all', null)).toBeNull();
    expect(guardTarget('all', 'u1')).toBeNull();
  });
});

describe('route table', () => {
  afterEach(cleanup);
  beforeEach(() => {
    clearSession();
    finishLogOut();
    loadRemote.mockClear();
  });

  it.each([
    ['/', 'mfe_entry/Home'],
    ['/nowhere/at/all', 'mfe_entry/Home'],
    ['/home', 'mfe_entry/Home'],
    ['/about', 'mfe_entry/About'],
    ['/contact', 'mfe_entry/Contact'],
    ['/signup', 'mfe_entry/Signup'],
    ['/login', 'mfe_entry/Login'],
  ])('logged out: %s loads %s', async (path, id) => {
    renderAt(path);
    expect(await screen.findByText(`loaded ${id}`)).toBeTruthy();
  });

  it.each([
    '/dashboard',
    '/compose/text',
    '/compose/image',
    '/compose/audio',
    '/user/u1',
    '/people',
    '/post/p1',
  ])('logged out: %s goes to /login', async path => {
    renderAt(path);
    expect(await screen.findByText('loaded mfe_entry/Login')).toBeTruthy();
  });

  it.each([
    ['/dashboard', 'mfe_feed/Dashboard'],
    ['/compose/text', 'mfe_compose/ComposeText'],
    ['/compose/image', 'mfe_compose/ComposeImage'],
    ['/compose/audio', 'mfe_compose/ComposeAudio'],
    ['/user/u1', 'mfe_profiles/Profile'],
    ['/people', 'mfe_profiles/People'],
    ['/post/p1', 'mfe_posts/PostPage'],
  ])('logged in: %s loads %s', async (path, id) => {
    setSession('u1');
    renderAt(path);
    expect(await screen.findByText(`loaded ${id}`)).toBeTruthy();
  });

  it.each(['/login', '/signup'])(
    'signed in: %s goes to /dashboard on route entry',
    async path => {
      setSession('u1');
      renderAt(path);
      expect(await screen.findByText('loaded mfe_feed/Dashboard')).toBeTruthy();
    },
  );

  it('signed in: an unknown path goes to /home', async () => {
    setSession('u1');
    renderAt('/nowhere/at/all');
    expect(await screen.findByText('loaded mfe_entry/Home')).toBeTruthy();
  });

  it('follows a session event on a logged-in route: a log out sends the visitor to /login', async () => {
    setSession('u1');
    renderAt('/people');
    expect(await screen.findByText('loaded mfe_profiles/People')).toBeTruthy();
    act(() => {
      clearSession();
    });
    expect(await screen.findByText('loaded mfe_entry/Login')).toBeTruthy();
    expect(screen.queryByText('loaded mfe_profiles/People')).toBeNull();
  });

  it('a session event during a Log Out started by the nav sends the visitor to /home, not /login', async () => {
    setSession('u1');
    renderAt('/people');
    expect(await screen.findByText('loaded mfe_profiles/People')).toBeTruthy();
    act(() => {
      startLogOut();
      clearSession();
    });
    expect(await screen.findByText('loaded mfe_entry/Home')).toBeTruthy();
    expect(screen.queryByText('loaded mfe_entry/Login')).toBeNull();
  });

  it('does not redirect from /login on a session event while mounted', async () => {
    renderAt('/login');
    expect(await screen.findByText('loaded mfe_entry/Login')).toBeTruthy();
    act(() => {
      setSession('u1');
    });
    expect(screen.getByText('loaded mfe_entry/Login')).toBeTruthy();
    expect(screen.queryByText('loaded mfe_feed/Dashboard')).toBeNull();
  });
});
