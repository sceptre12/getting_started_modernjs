import { lazy } from 'react';
import { RemoteBoundary } from '@funglr/contract';

const HomePage = lazy(() => import('funglr_welcome/HomePage'));

export default function HomeRoute() {
  return (
    <RemoteBoundary>
      <HomePage />
    </RemoteBoundary>
  );
}
