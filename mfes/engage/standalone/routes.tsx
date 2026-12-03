import { Route, Routes } from '@modern-js/runtime/router';
import { useEffect, useState } from 'react';
import CommentThread from '../src/exposed/CommentThread';
import LikeButton from '../src/exposed/LikeButton';
import NotesCount from '../src/exposed/NotesCount';
import ReblogButton from '../src/exposed/ReblogButton';
import { seedPost } from './seed';

function EngageHost() {
  const [postId, setPostId] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    seedPost().then(id => {
      if (alive) {
        setPostId(id);
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  if (postId === null) {
    return null;
  }
  return (
    <main>
      <LikeButton postId={postId} />
      <ReblogButton postId={postId} />
      <NotesCount postId={postId} />
      <CommentThread postId={postId} expanded={false} />
    </main>
  );
}

/** Routes this package mounts when it runs on its own (`pnpm --filter @funglr/mfe-engage dev|serve`). */
export function StandaloneRoutes() {
  return (
    <Routes>
      <Route path="/" element={<EngageHost />} />
    </Routes>
  );
}
