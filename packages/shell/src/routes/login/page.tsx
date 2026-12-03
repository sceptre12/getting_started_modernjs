import { lazy } from 'react';
import { RemoteBoundary } from '@funglr/contract';

const LoginPage = lazy(() => import('funglr_welcome/LoginPage'));

export default function LoginRoute() {
  return (
    <RemoteBoundary>
      <LoginPage />
    </RemoteBoundary>
  );
}
