import { describe, expect, it } from 'vitest';

import { PNPM_VERSION, pnpmCommand, runBuild } from './lib/desk-run.mjs';
import { changedSpecs, selectSpecs } from './lib/e2e-select.mjs';

describe('desk-e2e spec selection', () => {
  it('keeps only changed top-level e2e specs', () => {
    expect(
      selectSpecs([
        'e2e/b.spec.ts',
        'e2e/support/x.ts',
        'src/a.ts',
        'e2e/a.spec.ts',
      ]),
    ).toEqual({ mode: 'changed', files: ['e2e/a.spec.ts', 'e2e/b.spec.ts'] });
  });

  it('runs all when no spec changed', () => {
    expect(selectSpecs(['README.md'])).toEqual({ mode: 'all', files: [] });
  });

  it('uses the merge base with ab2/team-a', () => {
    const calls: string[][] = [];
    const runGit = (args: string[]) => {
      calls.push(args);
      return args[0] === 'merge-base' ? 'abc123' : 'e2e/a.spec.ts\n';
    };
    expect(changedSpecs(runGit)).toEqual({
      mode: 'changed',
      files: ['e2e/a.spec.ts'],
    });
    expect(calls[0]).toEqual(['merge-base', 'HEAD', 'ab2/team-a']);
    expect(calls[1]).toEqual([
      'diff',
      '--name-only',
      'abc123',
      'HEAD',
      '--',
      'e2e',
    ]);
  });

  it('falls back to all when the merge base is unavailable', () => {
    const runGit = () => {
      throw new Error('no ref');
    };
    expect(changedSpecs(runGit)).toEqual({ mode: 'all', files: [] });
  });
});

describe('desk wrappers spawn pnpm through corepack', () => {
  it('pins the version from package.json packageManager', () => {
    expect(PNPM_VERSION).toBe('9.15.9');
  });

  it('prefixes corepack and the pinned pnpm', () => {
    expect(pnpmCommand(['e2e', '--reporter=line', 'e2e/a.spec.ts'])).toEqual([
      'corepack',
      ['pnpm@9.15.9', 'e2e', '--reporter=line', 'e2e/a.spec.ts'],
    ]);
  });

  it('builds with corepack pnpm and never a bare pnpm', () => {
    const calls: unknown[][] = [];
    const run = (...call: unknown[]) => {
      calls.push(call);
      return { status: 0 };
    };
    const env = { PATH: '/bin' };
    expect(runBuild(env, run as never)).toEqual({ status: 0 });
    expect(calls).toHaveLength(1);
    expect(calls[0][0]).toBe('corepack');
    expect(calls[0][1]).toEqual(['pnpm@9.15.9', 'build']);
    expect(calls[0][2]).toMatchObject({ env });
  });
});
