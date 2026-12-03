import { describe, expect, it } from 'vitest';
import { guardTarget, routeAccess } from '../src/guard';

const session = { userId: 'u1', startedAt: 1 };

describe('routeAccess (exact route patterns)', () => {
  it.each([
    ['/home', 'public'],
    ['/about', 'public'],
    ['/contact', 'public'],
    ['/signup', 'logged-out'],
    ['/login', 'logged-out'],
    ['/dashboard', 'logged-in'],
    ['/compose/text', 'logged-in'],
    ['/compose/image', 'logged-in'],
    ['/compose/audio', 'logged-in'],
    ['/user/abc-123', 'logged-in'],
    ['/people', 'logged-in'],
    ['/post/p-9', 'logged-in'],
    ['/compose/xyz', 'unknown'],
    ['/compose', 'unknown'],
    ['/user', 'unknown'],
    ['/user/a/b', 'unknown'],
    ['/post', 'unknown'],
    ['/dashboard/extra', 'unknown'],
    ['/no/such/path', 'unknown'],
    ['/', 'unknown'],
  ])('%s is %s', (path, access) => {
    expect(routeAccess(path)).toBe(access);
  });
});

describe('guardTarget', () => {
  it('sends logged-out visitors of logged-in routes to /login', () => {
    for (const path of [
      '/dashboard',
      '/compose/text',
      '/compose/image',
      '/compose/audio',
      '/user/u2',
      '/people',
      '/post/p1',
    ]) {
      expect(guardTarget(path, null)).toBe('/login');
      expect(guardTarget(path, session)).toBeNull();
    }
  });

  it('sends signed-in visitors of /login and /signup to /dashboard', () => {
    expect(guardTarget('/login', session)).toBe('/dashboard');
    expect(guardTarget('/signup', session)).toBe('/dashboard');
    expect(guardTarget('/login', null)).toBeNull();
    expect(guardTarget('/signup', null)).toBeNull();
  });

  it('never redirects public or unknown paths (the catch-all handles unknown)', () => {
    for (const path of ['/home', '/about', '/contact', '/compose/xyz', '/x']) {
      expect(guardTarget(path, null)).toBeNull();
      expect(guardTarget(path, session)).toBeNull();
    }
  });
});
