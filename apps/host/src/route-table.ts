// The host route table (contracts/routes.md). Paths are exact; a remote
// serves the paths listed against it (RT-1).
export type Access = 'all' | 'out' | 'in';
export type RemoteName =
  | 'mfe_auth'
  | 'mfe_compose'
  | 'mfe_post'
  | 'mfe_comments'
  | 'mfe_profile'
  | 'mfe_feed';

export type RouteEntry =
  | { path: string; access: Access; page: 'home' | 'about' | 'contact' }
  | { path: string; access: Access; remote: RemoteName };

export const ROUTE_TABLE: readonly RouteEntry[] = [
  { path: '/home', access: 'all', page: 'home' },
  { path: '/about', access: 'all', page: 'about' },
  { path: '/contact', access: 'all', page: 'contact' },
  { path: '/signup', access: 'out', remote: 'mfe_auth' },
  { path: '/login', access: 'out', remote: 'mfe_auth' },
  { path: '/dashboard', access: 'in', remote: 'mfe_feed' },
  { path: '/compose/text', access: 'in', remote: 'mfe_compose' },
  { path: '/compose/image', access: 'in', remote: 'mfe_compose' },
  { path: '/compose/audio', access: 'in', remote: 'mfe_compose' },
  { path: '/user/:userId', access: 'in', remote: 'mfe_profile' },
  { path: '/people', access: 'in', remote: 'mfe_profile' },
  { path: '/post/:postId', access: 'in', remote: 'mfe_post' },
];

export const HOME_PATH = '/home';
export const LOGIN_PATH = '/login';
export const DASHBOARD_PATH = '/dashboard';
