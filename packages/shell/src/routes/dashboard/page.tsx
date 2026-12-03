import { lazy } from 'react';
import { RemoteBoundary } from '@funglr/contract';

const DashboardPage = lazy(() => import('funglr_feed/DashboardPage'));

export default function DashboardRoute() {
  return (
    <RemoteBoundary>
      <DashboardPage />
    </RemoteBoundary>
  );
}
