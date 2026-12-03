import { Navigate } from '@modern-js/runtime/router';

// Unknown paths (for everyone, logged in or not) go to /home.
export default function CatchAll() {
  return <Navigate to="/home" replace />;
}
