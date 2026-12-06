// Desk wrapper for Scenario 4 (OD-1, PLAN-R1-2). Started by the desk with no
// environment, it does both runs itself: run 1 on the fixed 41090 block, run 2
// on dev 41061 / serve 41071 (lane/d block). Builds first when a dist is
// missing or was built for another block, starts `scripts/serve.mjs`, runs
// `scripts/browser-mount-check.mjs`, stops every server it started, and prints
// exactly one `PASS` or `FAIL <n>` line (FAIL if either run fails).
import {
  deskBaseEnv,
  ensureBuild,
  failuresFrom,
  log,
  printResult,
  withServe,
} from './lib/desk-run.mjs';

const RUNS = [
  { label: 'run 1 (fixed block 41080/41090)', bases: {} },
  {
    label: 'run 2 (dev 41061, serve 41071)',
    bases: { FUNGLR_DEV_PORT_BASE: '41061', FUNGLR_SERVE_PORT_BASE: '41071' },
  },
];

async function main() {
  let failures = 0;
  const base = deskBaseEnv(process.env);
  for (const run of RUNS) {
    const env = { ...base, ...run.bases };
    delete env.FUNGLR_BASE_URL;
    log(`browser-mount ${run.label}`);
    if (!ensureBuild(env)) {
      failures += 1;
      continue;
    }
    const result = await withServe(env, 'node', [
      'scripts/browser-mount-check.mjs',
    ]);
    if (result.status !== 0) {
      failures += failuresFrom(result.stdout);
    }
  }
  printResult(failures);
}

main().catch(error => {
  log(`desk-browser-mount error: ${error.message}`);
  printResult(1);
});
