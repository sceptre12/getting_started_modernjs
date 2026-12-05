// Desk wrapper for `pnpm e2e` (OD-1, owner R203). Builds first when a dist is
// missing, starts `scripts/serve.mjs` on the fixed 41090 block, runs the
// e2e/*.spec.ts files changed against the merge base with ab2/team-a (all
// specs when none changed or there is no merge base: the final bar) with
// FUNGLR_BASE_URL=http://localhost:41090, stops the server, and prints exactly
// one `PASS` or `FAIL <n>` line.
import { execFileSync } from 'node:child_process';

import { changedSpecs } from './lib/e2e-select.mjs';
import {
  ensureBuild,
  log,
  pnpmCommand,
  printResult,
  withServe,
  withoutBases,
} from './lib/desk-run.mjs';
import { REPO_ROOT } from './lib/stack-config.mjs';

const BASE_URL = 'http://localhost:41090';

function runGit(args) {
  return execFileSync('git', args, {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
}

async function main() {
  const env = { ...withoutBases(process.env), FUNGLR_BASE_URL: BASE_URL };
  if (!ensureBuild(env)) {
    printResult(1);
    return;
  }
  const selection = changedSpecs(runGit);
  log(`e2e selection: ${selection.mode} ${selection.files.join(' ')}`.trim());
  const [command, args] = pnpmCommand([
    'e2e',
    '--reporter=line',
    ...selection.files,
  ]);
  const result = await withServe(env, command, args);
  const failed = /(\d+) failed/.exec(result.stdout);
  printResult(result.status === 0 ? 0 : Number(failed?.[1] ?? 1));
}

main().catch(error => {
  log(`desk-e2e error: ${error.message}`);
  printResult(1);
});
