// Dev helper: runs every package's dev server in parallel on the dev ports of
// FUNGLR_DEV_PORT_BASE (default 41080), resolved by each modern.config.ts.
import { spawn } from 'node:child_process';

import { REPO_ROOT, resolveBases } from './lib/stack-config.mjs';

const bases = resolveBases();
process.stderr.write(`dev base ${bases.dev}, serve base ${bases.serve}\n`);
const child = spawn(
  'pnpm',
  ['--filter', '@funglr/*', '--parallel', '--if-present', 'run', 'dev'],
  { cwd: REPO_ROOT, stdio: 'inherit', env: process.env },
);
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => child.kill(signal));
}
child.on('exit', code => {
  process.exitCode = code ?? 1;
});
