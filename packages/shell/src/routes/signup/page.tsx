import { lazy } from 'react';
import { RemoteBoundary } from '@funglr/contract';

const SignupPage = lazy(() => import('funglr_welcome/SignupPage'));

export default function SignupRoute() {
  return (
    <RemoteBoundary>
      <SignupPage />
    </RemoteBoundary>
  );
}
