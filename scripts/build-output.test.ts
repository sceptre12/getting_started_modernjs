import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { remotesMissingFromHost } from './lib/build-facts.mjs';
import {
  REMOTES,
  REPO_ROOT,
  distDir,
  indexFile,
  remoteEntryPath,
  resolveBases,
} from './lib/stack-config.mjs';

describe('build output (run after pnpm build)', () => {
  it('has a host index page', () => {
    const index = indexFile(distDir(REPO_ROOT, 'host'));
    expect(index).not.toBeNull();
  });

  it.each(REMOTES.map(item => item.name))(
    'writes a non-empty remoteEntry.js for %s (MF-1)',
    name => {
      const entry = remoteEntryPath(REPO_ROOT, name);
      expect(existsSync(entry)).toBe(true);
      expect(statSync(entry).size).toBeGreaterThan(0);
    },
  );

  it('bakes the remote URLs of this lane block into the host (TC-11)', () => {
    expect(remotesMissingFromHost(REPO_ROOT, resolveBases())).toEqual([]);
  });

  it('names the host so it sorts after every remote (share-scope tie-break)', () => {
    const manifest = JSON.parse(
      readFileSync(
        path.join(distDir(REPO_ROOT, 'host'), 'mf-manifest.json'),
        'utf8',
      ),
    );
    for (const item of REMOTES) {
      expect(manifest.name > item.remote).toBe(true);
    }
  });
});
