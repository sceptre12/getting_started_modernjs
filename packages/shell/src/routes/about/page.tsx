import { lazy } from 'react';
import { RemoteBoundary } from '@funglr/contract';

const AboutPage = lazy(() => import('funglr_welcome/AboutPage'));

export default function AboutRoute() {
  return (
    <RemoteBoundary>
      <AboutPage />
    </RemoteBoundary>
  );
}
