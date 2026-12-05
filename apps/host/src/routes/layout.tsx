import { Shell } from '../components/Shell';

// The shell owns every path of contracts/routes.md; the file routes below only
// make Modern.js hand each path (including unknown ones) to it.
export default function Layout() {
  return <Shell />;
}
