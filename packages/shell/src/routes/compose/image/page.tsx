import { lazy } from 'react';
import { RemoteBoundary } from '@funglr/contract';

const ComposePage = lazy(() => import('funglr_compose/ComposePage'));

export default function ComposeImageRoute() {
  return (
    <RemoteBoundary>
      <ComposePage kind="image" />
    </RemoteBoundary>
  );
}
