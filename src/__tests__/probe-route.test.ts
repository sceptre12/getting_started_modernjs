// @vitest-environment node
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

interface RouteNode {
  path?: string;
  children?: RouteNode[];
}
type Walk = (
  dirname: string,
  rootDir: string,
  alias: { name: string; basename: string },
  entryName: string,
  isMainEntry: boolean,
  oldVersion: boolean,
) => Promise<RouteNode | RouteNode[] | null>;

function paths(nodes: RouteNode[], prefix = ''): string[] {
  return nodes.flatMap(node => {
    const full = `${prefix}${node.path ? `/${node.path}` : ''}`.replace(
      /\/+/g,
      '/',
    );
    return [full, ...paths(node.children ?? [], full)];
  });
}

// Tied to @modern-js/runtime 2.58.2 internals (nestedRoutes.js walk()); removed with the probe route.
// Guards the temporary probe route of unit u3: Modern.js reads a route directory that starts with `__` as a
// pathless group, so the directory is `.__probe` (a dot in a directory name becomes a `/` in the route path).
describe('probe route', () => {
  it('file routing yields the literal path /__probe', async () => {
    // the package `exports` map hides this file, so it is loaded by its path
    const nestedRoutes = path.resolve(
      __dirname,
      '../../node_modules/@modern-js/runtime/dist/cjs/router/cli/code/nestedRoutes.js',
    );
    const { walk } = createRequire(__filename)(nestedRoutes) as {
      walk: Walk;
    };
    const routesDir = path.resolve(__dirname, '../routes');
    const tree = await walk(
      routesDir,
      routesDir,
      { name: '@_modern_js_src', basename: path.resolve(__dirname, '..') },
      'main',
      true,
      false,
    );
    const roots = [tree ?? []].flat();
    expect(paths(roots)).toContain('/__probe');
  });
});
