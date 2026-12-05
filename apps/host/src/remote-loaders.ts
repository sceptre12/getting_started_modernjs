import type { ComponentType } from 'react';
import type { RemoteName } from './route-table';

type Loader = () => Promise<{ default: ComponentType }>;

// Each remote's `./App` is imported lazily, the first time one of its paths
// opens (RT-1). Unit tests mock this module at its boundary.
export const remoteLoaders: Record<RemoteName, Loader> = {
  mfe_auth: () => import('mfe_auth/App'),
  mfe_compose: () => import('mfe_compose/App'),
  mfe_post: () => import('mfe_post/App'),
  mfe_comments: () => import('mfe_comments/App'),
  mfe_profile: () => import('mfe_profile/App'),
  mfe_feed: () => import('mfe_feed/App'),
};
