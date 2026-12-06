import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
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
