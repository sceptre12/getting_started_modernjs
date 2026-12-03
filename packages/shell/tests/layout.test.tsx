import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
  type NavigateFunction,
} from '@modern-js/runtime/router';
import { endSession, startSession } from '@funglr/contract';
import Layout from '../src/routes/layout';
import Index from '../src/routes/page';
import CatchAll from '../src/routes/$';

const KNOWN = [
  'home',
  'about',
  'contact',
  'signup',
  'login',
  'dashboard',
  'compose/text',
  'compose/image',
  'compose/audio',
  'user/:userId',
  'people',
  'post/:postId',
];

// The memory router's current location and navigate, for the assertions.
interface Probe {
  state: { location: { pathname: string } };
  navigate: (to: string, opts?: { replace?: boolean }) => void;
}

function Where() {
  const location = useLocation();
  return <p>page {location.pathname}</p>;
}

function Spy({ probe }: { probe: Probe }) {
  const location = useLocation();
  const navigate: NavigateFunction = useNavigate();
  probe.state.location = location;
  probe.navigate = (to, opts) => navigate(to, opts);
  return null;
}

function setup(path: string): Probe {
  const probe: Probe = {
    state: { location: { pathname: '' } },
    navigate: () => undefined,
  };
  render(
    <MemoryRouter initialEntries={[path]}>
      <Spy probe={probe} />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Index />} />
          {KNOWN.map(p => (
            <Route key={p} path={p} element={<Where />} />
          ))}
          <Route path="*" element={<CatchAll />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
  return probe;
}

const FOOTER = '© Copyright 2058, Funglr Corporation';
const nav = () => screen.getByRole('navigation', { name: 'Main' });
const navLinks = () =>
  within(nav())
    .getAllByRole('link')
    .map(a => [a.textContent, a.getAttribute('href')]);

afterEach(() => {
  cleanup();
  endSession();
});

describe('nav and footer', () => {
  it('logged out: brand, Home, About, Contact, SignUp, Login and the footer', () => {
    setup('/home');
    expect(navLinks()).toEqual([
      ['Funglr', '/home'],
      ['Home', '/home'],
      ['About', '/about'],
      ['Contact', '/contact'],
      ['SignUp', '/signup'],
      ['Login', '/login'],
    ]);
    expect(screen.getByText(FOOTER)).toBeTruthy();
    expect(within(nav()).queryByText('remote module stub')).toBeNull();
  });

  it('logged in: brand, Profile page, User Dashboard, People, the Log Out module, no footer', async () => {
    startSession('u-7');
    setup('/home');
    expect(navLinks()).toEqual([
      ['Funglr', '/home'],
      ['Profile page', '/user/u-7'],
      ['User Dashboard', '/dashboard'],
      ['People', '/people'],
    ]);
    expect(await within(nav()).findByText('remote module stub')).toBeTruthy();
    expect(screen.queryByText(FOOTER)).toBeNull();
  });
});

describe('redirects', () => {
  it('/ and unknown paths go to /home, logged out or in', () => {
    expect(setup('/').state.location.pathname).toBe('/home');
    cleanup();
    expect(setup('/compose/xyz').state.location.pathname).toBe('/home');
    cleanup();
    startSession('u-1');
    expect(setup('/no/such/path').state.location.pathname).toBe('/home');
  });

  it('a logged-out arrival at a logged-in route goes to /login', () => {
    expect(setup('/post/p1').state.location.pathname).toBe('/login');
    expect(screen.getByText('page /login')).toBeTruthy();
  });

  it('a signed-in arrival at /login or /signup goes to /dashboard', () => {
    startSession('u-1');
    expect(setup('/signup').state.location.pathname).toBe('/dashboard');
    cleanup();
    expect(setup('/login').state.location.pathname).toBe('/dashboard');
  });
});

describe('session-change rule: only arrival redirects', () => {
  it('a session start alone never redirects; signup/login land on the profile', () => {
    const router = setup('/signup');
    act(() => {
      startSession('u-new');
    });
    expect(router.state.location.pathname).toBe('/signup');
    // startSession + navigate in the same tick (what signup and login do)
    act(() => {
      router.navigate('/user/u-new', { replace: true });
    });
    expect(router.state.location.pathname).toBe('/user/u-new');
    expect(screen.getByText('page /user/u-new')).toBeTruthy();
  });

  it('a session end alone never redirects; Log Out lands on /home', () => {
    startSession('u-1');
    const router = setup('/dashboard');
    act(() => {
      endSession();
    });
    expect(router.state.location.pathname).toBe('/dashboard');
    // navigate + endSession in the same tick (what Log Out does)
    startSession('u-1');
    act(() => {
      router.navigate('/home');
      endSession();
    });
    expect(router.state.location.pathname).toBe('/home');
  });

  it('arrival after a session change is guarded', () => {
    startSession('u-1');
    const router = setup('/people');
    act(() => {
      endSession();
    });
    act(() => {
      router.navigate('/dashboard');
    });
    expect(router.state.location.pathname).toBe('/login');
    act(() => {
      startSession('u-1');
    });
    act(() => {
      router.navigate('/signup');
    });
    expect(router.state.location.pathname).toBe('/dashboard');
  });
});
