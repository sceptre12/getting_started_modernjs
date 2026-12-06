import '@testing-library/jest-dom/vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { createMemoryRouter, RouterProvider } from '@modern-js/runtime/router';
import { getSession } from '@funglr/shared';
import { Shell } from './components/Shell';
import { loginAsNewUser } from './test-utils';

vi.mock('./remote-loaders', () => {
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

// jsdom's AbortSignal is not an instance of the AbortSignal that Node's
// (undici) Request checks, so the data router's `new Request(url, { signal })`
// throws on newer Node. The router only reads url, method, headers and signal
// from the request it hands to loaders, so a plain stand-in is enough here.
class FakeRequest {
  readonly url: string;

  readonly method: string = 'GET';

  readonly headers: Headers = new Headers();

  readonly signal: AbortSignal;

  constructor(url: string | { href: string }, init?: { signal?: AbortSignal }) {
    this.url = typeof url === 'string' ? url : url.href;
    this.signal = init?.signal ?? new AbortController().signal;
  }
}

beforeEach(() => {
  vi.stubGlobal('Request', FakeRequest);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// Log Out from a protected page must end on /home (RT-4) and never pass
// through /login. Modern.js runs the host under a data router whose routes
// carry loaders, so navigate() completes asynchronously (@remix-run/router
// startNavigation awaits handleLoaders). The real shell is rendered under such
// a router (the `*` route has an async loader) and every committed location
// is recorded.
describe('Log Out from a protected page (RT-4)', () => {
  it.each(['/dashboard', '/people', '/compose/text'])(
    'from %s ends on /home and never visits /login',
    async start => {
      const id = await loginAsNewUser();
      const path = start === '/people' ? `/user/${id}` : start;
      const router = createMemoryRouter(
        [
          {
            path: '/',
            element: <Shell />,
            children: [{ path: '*', loader: () => Promise.resolve(null) }],
          },
        ],
        { initialEntries: [path] },
      );
      const visited: string[] = [router.state.location.pathname];
      router.subscribe(state => {
        visited.push(state.location.pathname);
      });
      render(<RouterProvider router={router} />);

      await userEvent.click(
        await screen.findByRole('button', { name: 'Log Out' }),
      );

      await waitFor(() => expect(getSession()).toBeNull());
      await waitFor(() => expect(router.state.location.pathname).toBe('/home'));
      expect(
        await screen.findByRole('link', { name: 'Login' }),
      ).toBeInTheDocument();
      // Let any pending guard redirect run before checking the history.
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(router.state.location.pathname).toBe('/home');
      expect(visited).not.toContain('/login');
    },
  );
});

describe('a superseded Log Out navigation', () => {
  it('does not log the user out on a later arrival at /home', async () => {
    await loginAsNewUser();
    let release: () => void = () => undefined;
    let hold = false;
    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: <Shell />,
          children: [
            {
              path: '*',
              loader: () =>
                hold
                  ? new Promise<null>(resolve => {
                      hold = false;
                      release = () => resolve(null);
                    })
                  : Promise.resolve(null),
            },
          ],
        },
      ],
      { initialEntries: ['/dashboard'] },
    );
    render(<RouterProvider router={router} />);
    const button = await screen.findByRole('button', { name: 'Log Out' });

    // The /home loader hangs, so the Log Out navigation stays pending; another
    // navigation then supersedes (aborts) it.
    hold = true;
    await userEvent.click(button);
    await act(() => router.navigate('/people'));
    release();
    await waitFor(() => expect(router.state.location.pathname).toBe('/people'));

    await act(() => router.navigate('/home'));
    await waitFor(() => expect(router.state.location.pathname).toBe('/home'));
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(getSession()).not.toBeNull();
  });
});
