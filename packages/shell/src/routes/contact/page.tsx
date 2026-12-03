import { lazy } from 'react';
import { RemoteBoundary } from '@funglr/contract';

const ContactPage = lazy(() => import('funglr_welcome/ContactPage'));

export default function ContactRoute() {
  return (
    <RemoteBoundary>
      <ContactPage />
    </RemoteBoundary>
  );
}
