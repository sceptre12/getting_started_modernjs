import { useLocation } from '@modern-js/runtime/router';

import LoginForm from './LoginForm';
import SignupForm from './SignupForm';

// RT-1: the host owns the route table and mounts this remote for /signup and
// /login. The path decides the form, so it works under any mount point.
export default function App() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, '');
  if (path.endsWith('/signup')) {
    return <SignupForm />;
  }
  if (path.endsWith('/login')) {
    return <LoginForm />;
  }
  return null;
}
