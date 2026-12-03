import { Route, Routes } from '@modern-js/runtime/router';
import PostPage from '../src/exposed/PostPage';

/** Routes this package mounts when it runs on its own (`pnpm --filter @funglr/mfe-posts dev|serve`). */
export function StandaloneRoutes() {
  return (
    <Routes>
      <Route path="/post/:postId" element={<PostPage />} />
    </Routes>
  );
}
