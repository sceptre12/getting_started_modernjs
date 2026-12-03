import { Suspense } from 'react';
import { Navigate, Route, Routes } from '@modern-js/runtime/router';
import { Guard } from './Guard';
import { HOME_PATH, routeTable } from './routeTable';

/** Every path of the route table; `/` and any unknown path go to /home. */
export function AppRoutes() {
  return (
    <Routes>
      {routeTable.map(({ path, access, Component }) => (
        <Route
          key={path}
          path={path}
          element={
            <Guard key={path} access={access}>
              <Suspense fallback={<p>Loading...</p>}>
                <Component />
              </Suspense>
            </Guard>
          }
        />
      ))}
      <Route path="*" element={<Navigate to={HOME_PATH} replace />} />
    </Routes>
  );
}
