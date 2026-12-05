import { execFileSync } from 'node:child_process';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { countMfes } from './lib/build-facts.mjs';
import { REPO_ROOT } from './lib/stack-config.mjs';

describe('count-mfes', () => {
  it('counts six remote entries and never the host', () => {
    expect(countMfes(REPO_ROOT)).toBe(6);
  });

  it('prints MFES: 6', () => {
    const output = execFileSync(
      'node',
      [path.join(REPO_ROOT, 'scripts', 'count-mfes.mjs')],
      { encoding: 'utf8' },
    );
    expect(output.trim()).toBe('MFES: 6');
  });
});
