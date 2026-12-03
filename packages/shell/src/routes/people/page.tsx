import { lazy } from 'react';
import { RemoteBoundary } from '@funglr/contract';

const PeoplePage = lazy(() => import('funglr_people/PeoplePage'));

export default function PeopleRoute() {
  return (
    <RemoteBoundary>
      <PeoplePage />
    </RemoteBoundary>
  );
}
