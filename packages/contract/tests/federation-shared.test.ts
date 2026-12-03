import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { shared } from '../federation-shared';

// The `shared` block is written out in each of the 7 federation configs
// (a config cannot import it: the config loader leaves the workspace
// package external and Node cannot load its .ts). This test keeps them equal.
const packagesDir = path.resolve(__dirname, '../..');
const configs = [
  'shell',
  ...['welcome', 'compose', 'posts', 'comments', 'people', 'feed'].map(
    n => `mfe-${n}`,
  ),
].map(pkg => path.join(packagesDir, pkg, 'module-federation.config.ts'));

function sharedBlock(file: string): Record<string, unknown> {
  const text = fs.readFileSync(file, 'utf8');
  const match = text.match(/\n {2}shared: (\{[\s\S]*?\n {2}\}),\n/);
  if (!match) {
    throw new Error(`no shared block in ${file}`);
  }
  const json = match[1]
    .replace(/'/g, '"')
    .replace(/([{,]\s*)([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":')
    .replace(/,(\s*[}\]])/g, '$1');
  return JSON.parse(json);
}

describe('federation shared block', () => {
  it('is react, react-dom and the router, all singletons', () => {
    expect(shared).toEqual({
      react: { singleton: true },
      'react-dom': { singleton: true },
      '@modern-js/runtime/router': { singleton: true },
    });
  });

  it.each(configs)('%s declares exactly the contract block', file => {
    expect(fs.existsSync(file)).toBe(true);
    expect(sharedBlock(file)).toEqual(shared);
  });
});
