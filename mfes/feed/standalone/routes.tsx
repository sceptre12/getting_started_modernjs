import { Route, Routes } from '@modern-js/runtime/router';
import Dashboard from '../src/exposed/Dashboard';
import UserPage from './stubs/UserPage';
import PeoplePage from './stubs/PeoplePage';

/** Routes this package mounts when it runs on its own (`pnpm --filter @funglr/mfe-feed dev|serve`). */
export function StandaloneRoutes() {
  return (
    <Routes>
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/user/:userId" element={<UserPage />} />
      <Route path="/people" element={<PeoplePage />} />
    </Routes>
  );
}
