import { lazy } from 'react';
import { RemoteBoundary } from '@funglr/contract';

const ProfilePage = lazy(() => import('funglr_people/ProfilePage'));

export default function UserUserIdRoute() {
  return (
    <RemoteBoundary>
      <ProfilePage />
    </RemoteBoundary>
  );
}
