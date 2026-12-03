import type { ComponentType } from 'react';
import { lazyRemote } from './remote';

export type Access = 'all' | 'logged-out' | 'logged-in';

export interface AppRoute {
  /** react-router path, relative to the site root */
  path: string;
  access: Access;
  Component: ComponentType;
}

export const HOME_PATH = '/home';
export const LOGIN_PATH = '/login';
export const DASHBOARD_PATH = '/dashboard';

/** The route table of contracts/ui-names.md: each path mapped to its remote module. `/` and unknown paths redirect to /home. */
export const routeTable: AppRoute[] = [
  { path: '/home', access: 'all', Component: lazyRemote('mfe_entry/Home') },
  { path: '/about', access: 'all', Component: lazyRemote('mfe_entry/About') },
  {
    path: '/contact',
    access: 'all',
    Component: lazyRemote('mfe_entry/Contact'),
  },
  {
    path: '/signup',
    access: 'logged-out',
    Component: lazyRemote('mfe_entry/Signup'),
  },
  {
    path: '/login',
    access: 'logged-out',
    Component: lazyRemote('mfe_entry/Login'),
  },
  {
    path: '/dashboard',
    access: 'logged-in',
    Component: lazyRemote('mfe_feed/Dashboard'),
  },
  {
    path: '/compose/text',
    access: 'logged-in',
    Component: lazyRemote('mfe_compose/ComposeText'),
  },
  {
    path: '/compose/image',
    access: 'logged-in',
    Component: lazyRemote('mfe_compose/ComposeImage'),
  },
  {
    path: '/compose/audio',
    access: 'logged-in',
    Component: lazyRemote('mfe_compose/ComposeAudio'),
  },
  {
    path: '/user/:userId',
    access: 'logged-in',
    Component: lazyRemote('mfe_profiles/Profile'),
  },
  {
    path: '/people',
    access: 'logged-in',
    Component: lazyRemote('mfe_profiles/People'),
  },
  {
    path: '/post/:postId',
    access: 'logged-in',
    Component: lazyRemote('mfe_posts/PostPage'),
  },
];
