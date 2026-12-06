import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  PNPM_VERSION,
  createPnpmShimDir,
  deskBaseEnv,
  pnpmCommand,
  runBuild,
  withPnpmShim,
} from './lib/desk-run.mjs';
import { changedSpecs, selectSpecs } from './lib/e2e-select.mjs';
import { REPO_ROOT } from './lib/stack-config.mjs';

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

describe('desk wrappers put a pnpm shim first on PATH', () => {
  it('creates a new distinct dir per call', () => {
    const a = createPnpmShimDir();
    const b = createPnpmShimDir();
    expect(a).not.toBe(b);
    expect(path.basename(a)).toMatch(/^funglr-pnpm-shim-/);
  });

  it('writes an executable pnpm that execs corepack with the pinned version', () => {
    const file = path.join(createPnpmShimDir(), 'pnpm');
    expect(fs.readFileSync(file, 'utf8')).toBe(
      '#!/bin/sh\nexec corepack pnpm@9.15.9 "$@"\n',
    );
    expect(() => fs.accessSync(file, fs.constants.X_OK)).not.toThrow();
  });

  it('puts the dir first, keeps the old PATH, and does not mutate the input', () => {
    const env = { PATH: '/usr/bin:/bin', HOME: '/h' };
    const next = withPnpmShim(env);
    const [first, ...rest] = next.PATH.split(path.delimiter);
    expect(fs.existsSync(path.join(first, 'pnpm'))).toBe(true);
    expect(rest.join(path.delimiter)).toBe('/usr/bin:/bin');
    expect(next.HOME).toBe('/h');
    expect(env).toEqual({ PATH: '/usr/bin:/bin', HOME: '/h' });
  });

  it('handles a missing PATH', () => {
    expect(withPnpmShim({}).PATH.startsWith(path.sep)).toBe(true);
  });

  it('applies the shim and drops port bases in the wrapper base env', () => {
    const env = {
      PATH: '/bin',
      FUNGLR_DEV_PORT_BASE: '1',
      FUNGLR_SERVE_PORT_BASE: '2',
    };
    const next = deskBaseEnv(env);
    expect(next.PATH.endsWith(`${path.delimiter}/bin`)).toBe(true);
    expect(next.PATH.split(path.delimiter)[0]).toMatch(/funglr-pnpm-shim-/);
    expect(next.FUNGLR_DEV_PORT_BASE).toBeUndefined();
    expect(next.FUNGLR_SERVE_PORT_BASE).toBeUndefined();
  });

  it('wires both wrappers through deskBaseEnv', () => {
    for (const name of ['desk-e2e.mjs', 'desk-browser-mount.mjs']) {
      const source = fs.readFileSync(
        path.join(REPO_ROOT, 'scripts', name),
        'utf8',
      );
      expect(source).toContain('deskBaseEnv(process.env)');
    }
  });
});
