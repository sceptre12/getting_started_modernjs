// `pnpm check:build` (TC-3): the checks that need dist/ or live servers. Run
// after `pnpm build`, with the same FUNGLR_*_PORT_BASE values the build used.
import { spawnSync } from 'node:child_process';

import { REPO_ROOT } from './lib/stack-config.mjs';

function step(label, command, args) {
  process.stderr.write(`check:build: ${label}\n`);
  const result = spawnSync(command, args, {
    cwd: REPO_ROOT,
    env: process.env,
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    process.stderr.write(`check:build: FAILED at ${label}\n`);
    process.exit(result.status ?? 1);
  }
}

step('build-output, serve, count-mfes and desk-e2e selection tests', 'pnpm', [
  'exec',
  'vitest',
  'run',
  '--config',
  'scripts/vitest.config.ts',
]);
step('standalone check of auth', 'node', ['scripts/standalone-check.mjs', 'auth']);
process.stderr.write('check:build: ok\n');
