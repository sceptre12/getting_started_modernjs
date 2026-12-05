import '@testing-library/jest-dom/vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement, useEffect } from 'react';
import { useNavigate, useParams } from '@modern-js/runtime/router';
import { createUser, getSession, getUser, setSession } from '@funglr/shared';
import { ROUTE_TABLE } from './route-table';
import { loginAsNewUser, renderAt } from './test-utils';

vi.mock('@funglr/shared', async importOriginal => {
  const actual = await importOriginal<typeof import('@funglr/shared')>();
  return { ...actual, getUser: vi.fn(actual.getUser) };
});

vi.mock('./remote-loaders', async () => {
  const { createElement } = await import('react');
  const make = (name: string) => () =>
    Promise.resolve({
      default: () => createElement('p', null, `remote ${name}`),
    });
  return {
    remoteLoaders: {
      mfe_auth: make('mfe_auth'),
      mfe_compose: make('mfe_compose'),
      mfe_post: make('mfe_post'),
      mfe_comments: make('mfe_comments'),
      mfe_profile: make('mfe_profile'),
      mfe_feed: make('mfe_feed'),
    },
  };
});

const where = () => screen.getByTestId('where').textContent;

describe('nav and footer (criterion 1)', () => {
  it('logged out: brand, five links and the footer', () => {
    renderAt('/home');
    const nav = screen.getByRole('navigation');
    for (const name of [
      'Funglr',
      'Home',
      'About',
      'Contact',
      'SignUp',
      'Login',
    ]) {
      expect(within(nav).getByRole('link', { name })).toBeInTheDocument();
    }
    expect(within(nav).queryByRole('button', { name: 'Log Out' })).toBeNull();
    expect(
      screen.getByText('© Copyright 2058, Funglr Corporation'),
    ).toBeInTheDocument();
  });

  it('logged in: own nav items, no footer', async () => {
    const id = await loginAsNewUser();
    renderAt('/dashboard');
    const nav = screen.getByRole('navigation');
    const profile = await within(nav).findByRole('link', {
      name: 'Profile page',
    });
    expect(profile).toHaveAttribute('href', `/user/${id}`);
    for (const name of ['User Dashboard', 'People']) {
      expect(within(nav).getByRole('link', { name })).toBeInTheDocument();
    }
    expect(
      within(nav).getByRole('button', { name: 'Log Out' }),
    ).toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: 'Login' })).toBeNull();
    expect(screen.queryByText(/Copyright 2058/)).toBeNull();
  });
});

describe('public pages (criterion 1)', () => {
  it.each(['Home', 'About', 'Contact'])('%s page has its h1', async name => {
    renderAt(`/${name.toLowerCase()}`);
    expect(
      await screen.findByRole('heading', { level: 1, name }),
    ).toBeInTheDocument();
  });
});

describe('redirects RT-2 (criterion 1)', () => {
  it('/ goes to /home', async () => {
    renderAt('/');
    await waitFor(() => expect(where()).toBe('/home'));
  });

  it('an unknown path goes to /home', async () => {
    renderAt('/no/such/page');
    await waitFor(() => expect(where()).toBe('/home'));
  });

  it('logged out on a protected path goes to /login', async () => {
    renderAt('/dashboard');
    await waitFor(() => expect(where()).toBe('/login'));
    expect(await screen.findByText('remote mfe_auth')).toBeInTheDocument();
  });

  it.each(['/login', '/signup'])(
    'logged in on %s goes to /dashboard',
    async path => {
      await loginAsNewUser();
      renderAt(path);
      await waitFor(() => expect(where()).toBe('/dashboard'));
      expect(await screen.findByText('remote mfe_feed')).toBeInTheDocument();
    },
  );
});

describe('stale session (criterion 2)', () => {
  it('a userId not in users counts as logged out: session cleared, redirect', async () => {
    setSession('ghost-user');
    renderAt('/dashboard');
    await waitFor(() => expect(getSession()).toBeNull());
    await waitFor(() => expect(where()).toBe('/login'));
  });
});

describe('route table (criterion 3)', () => {
  const contractPaths = [
    '/home',
    '/about',
    '/contact',
    '/signup',
    '/login',
    '/dashboard',
    '/compose/text',
    '/compose/image',
    '/compose/audio',
    '/user/:userId',
    '/people',
    '/post/:postId',
  ];

  it('lists every path of contracts/routes.md', () => {
    const have = ROUTE_TABLE.map(entry => entry.path);
    for (const path of contractPaths) {
      expect(have, `route table is missing path ${path}`).toContain(path);
    }
  });

  it('every path renders its page or remote', async () => {
    await loginAsNewUser();
    for (const entry of ROUTE_TABLE) {
      const concrete = entry.path
        .replace(':userId', 'u1')
        .replace(':postId', 'p1');
      const { unmount } = renderAt(concrete);
      const expected =
        'remote' in entry
          ? `remote ${entry.remote}`
          : entry.page[0].toUpperCase() + entry.page.slice(1);
      const found = await waitFor(
        () => {
          if (entry.access === 'out') {
            // logged in: /login and /signup redirect to /dashboard
            return screen.getByText('remote mfe_feed');
          }
          return 'remote' in entry
            ? screen.getByText(expected)
            : screen.getByRole('heading', { level: 1, name: expected });
        },
        { timeout: 2000 },
      ).catch(() => null);
      expect(
        found,
        `path ${entry.path} did not render ${expected}`,
      ).not.toBeNull();
      unmount();
    }
  });
});

describe('remote failure RT-6 (criterion 1 and 3)', () => {
  it('shows the failure text in place and logs the remote name', async () => {
    const loaders = await import('./remote-loaders');
    const error = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    loaders.remoteLoaders.mfe_feed = () => Promise.reject(new Error('boom'));
    await loginAsNewUser();
    renderAt('/dashboard');
    expect(
      await screen.findByText('This section failed to load'),
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation')).toBeInTheDocument();
    expect(
      error.mock.calls.some(call => String(call[0]).includes('mfe_feed')),
    ).toBe(true);
    error.mockRestore();
  });
});

describe('Log Out (criterion 4)', () => {
  beforeEach(async () => {
    await loginAsNewUser();
  });

  it('clears the session and navigates to /home', async () => {
    renderAt('/people');
    const button = await screen.findByRole('button', { name: 'Log Out' });
    await userEvent.click(button);
    expect(getSession()).toBeNull();
    await waitFor(() => expect(where()).toBe('/home'));
    expect(
      await screen.findByRole('link', { name: 'Login' }),
    ).toBeInTheDocument();
  });
});

describe('remote seams (RT-4, RT-6, MF-2)', () => {
  it('the auth remote stays mounted while the session is checked (RT-4)', async () => {
    const loaders = await import('./remote-loaders');
    const original = loaders.remoteLoaders.mfe_auth;
    const user = await createUser({
      firstName: 'Bea',
      lastName: 'Mold',
      email: 'bea@example.com',
      password: 'secret1',
    });
    let release: () => void = () => undefined;
    const pending = new Promise<void>(resolve => {
      release = resolve;
    });
    const lookup = await getUser(user.id);
    vi.mocked(getUser).mockImplementationOnce(() => pending.then(() => lookup));
    const counts = { mounts: 0, unmounts: 0 };
    function Login() {
      const navigate = useNavigate();
      useEffect(() => {
        counts.mounts += 1;
        setSession(user.id);
        pending.then(() => navigate(`/user/${user.id}`)).catch(() => undefined);
        return () => {
          counts.unmounts += 1;
        };
      }, [navigate]);
      return createElement('p', null, 'remote mfe_auth');
    }
    loaders.remoteLoaders.mfe_auth = () => Promise.resolve({ default: Login });
    try {
      renderAt('/login');
      await waitFor(() => expect(counts.mounts).toBe(1));
      // status is "checking": getUser is still pending
      await waitFor(() => expect(getSession()).not.toBeNull());
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(counts).toEqual({ mounts: 1, unmounts: 0 });
      expect(screen.getByText('remote mfe_auth')).toBeInTheDocument();
      release();
      await waitFor(() => expect(where()).toBe(`/user/${user.id}`));
      expect(await screen.findByText('remote mfe_profile')).toBeInTheDocument();
    } finally {
      loaders.remoteLoaders.mfe_auth = original;
    }
  });

  it('a failed remote resets when the user navigates (RT-6)', async () => {
    const loaders = await import('./remote-loaders');
    const original = loaders.remoteLoaders.mfe_feed;
    const error = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    loaders.remoteLoaders.mfe_feed = () => Promise.reject(new Error('boom'));
    try {
      await loginAsNewUser();
      renderAt('/dashboard');
      expect(
        await screen.findByText('This section failed to load'),
      ).toBeInTheDocument();
      await userEvent.click(
        await screen.findByRole('link', { name: 'People' }),
      );
      expect(await screen.findByText('remote mfe_profile')).toBeInTheDocument();
      expect(screen.queryByText('This section failed to load')).toBeNull();
    } finally {
      loaders.remoteLoaders.mfe_feed = original;
      error.mockRestore();
    }
  });

  it('a remote reads its route param with useParams, no nested Routes (MF-2)', async () => {
    const loaders = await import('./remote-loaders');
    const original = loaders.remoteLoaders.mfe_profile;
    function Profile() {
      const { userId } = useParams();
      return createElement('p', null, `profile of ${userId}`);
    }
    loaders.remoteLoaders.mfe_profile = () =>
      Promise.resolve({ default: Profile });
    try {
      await loginAsNewUser();
      renderAt('/user/u42');
      expect(await screen.findByText('profile of u42')).toBeInTheDocument();
    } finally {
      loaders.remoteLoaders.mfe_profile = original;
    }
  });
});
