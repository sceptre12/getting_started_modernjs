import { Navigate } from '@modern-js/runtime/router';
import { HOME_PATH } from '../routeTable';

// The root route: `/` goes to /home. Modern.js file routing does not match `/` to the splat route ($.tsx),
// which still handles every unknown path.
export default function Root() {
  return <Navigate to={HOME_PATH} replace />;
}
