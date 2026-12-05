import { useLocation } from '@modern-js/runtime/router';

import PostForm from './PostForm';
import { kindForPath } from './paths';

// Serves /compose/text, /compose/image and /compose/audio (routes.md RT-1);
// the guard already ran in the host, any other path renders nothing.
export default function App() {
  const { pathname } = useLocation();
  const kind = kindForPath(pathname);
  if (!kind) {
    return null;
  }
  return <PostForm key={kind} kind={kind} />;
}
