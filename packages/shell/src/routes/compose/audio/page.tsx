import { lazy } from 'react';
import { RemoteBoundary } from '@funglr/contract';

const ComposePage = lazy(() => import('funglr_compose/ComposePage'));

export default function ComposeAudioRoute() {
  return (
    <RemoteBoundary>
      <ComposePage kind="audio" />
    </RemoteBoundary>
  );
}
