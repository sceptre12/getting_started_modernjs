import type { ReactElement } from 'react';
import { Navigate, Route, Routes } from '@modern-js/runtime/router';
import type { AuthState } from '../auth';
import {
  DASHBOARD_PATH,
  HOME_PATH,
  LOGIN_PATH,
  ROUTE_TABLE,
} from '../route-table';
import type { Access, RouteEntry } from '../route-table';
import { AboutPage, ContactPage, HomePage } from '../pages/PublicPages';
import { RemoteRoute } from './RemoteRoute';

const PAGES = { home: HomePage, about: AboutPage, contact: ContactPage };

// The guard (RT-2): logged out on a logged-in path goes to /login; logged in
// on /login or /signup goes to /dashboard. While the session is checked a
// logged-in path renders nothing (no redirect loop can start); a logged-out-only
// path keeps its children, so the auth remote stays mounted through a login.
function Guard({
  access,
  auth,
  children,
}: {
  access: Access;
  auth: AuthState;
  children: ReactElement;
}) {
  if (access === 'all') {
    return children;
  }
  if (auth.status === 'checking') {
    return access === 'out' ? children : null;
  }
  if (access === 'in' && auth.status === 'out') {
    return <Navigate to={LOGIN_PATH} replace />;
  }
  if (access === 'out' && auth.status === 'in') {
    return <Navigate to={DASHBOARD_PATH} replace />;
  }
  return children;
}

function element(entry: RouteEntry): ReactElement {
  if ('remote' in entry) {
    return <RemoteRoute remote={entry.remote} />;
  }
  const Page = PAGES[entry.page];
  return <Page />;
}

export function AppRoutes({ auth }: { auth: AuthState }) {
  return (
    <Routes>
      <Route path="/" element={<Navigate to={HOME_PATH} replace />} />
      {ROUTE_TABLE.map(entry => (
        <Route
          key={entry.path}
          path={entry.path}
          element={
            <Guard access={entry.access} auth={auth}>
              {element(entry)}
            </Guard>
          }
        />
      ))}
      <Route path="*" element={<Navigate to={HOME_PATH} replace />} />
    </Routes>
  );
}
