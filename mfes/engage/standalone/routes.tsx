import { Route, Routes } from '@modern-js/runtime/router';
import CommentThread from '../src/exposed/CommentThread';

/** Routes this package mounts when it runs on its own (`pnpm --filter @funglr/mfe-engage dev|serve`). */
export function StandaloneRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={<CommentThread postId="standalone" expanded />}
      />
    </Routes>
  );
}
