import { AppRoutes } from '../AppRoutes';

// Splat route: the shell's own route table (src/routeTable.tsx) resolves every path, so a direct load of any
// path, a refresh and an unknown path all reach the same guard and redirects.
export default function CatchAll() {
  return <AppRoutes />;
}
