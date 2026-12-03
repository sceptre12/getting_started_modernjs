import { Route, Routes } from '@modern-js/runtime/router';
import Profile from '../src/exposed/Profile';
import People from '../src/exposed/People';

/** Routes this package mounts when it runs on its own (`pnpm --filter @funglr/mfe-profiles dev|serve`). */
export function StandaloneRoutes() {
  return (
    <Routes>
      <Route path="/user/:userId" element={<Profile />} />
      <Route path="/people" element={<People />} />
    </Routes>
  );
}
