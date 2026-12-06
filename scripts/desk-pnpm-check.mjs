// Read-only resolver check for a desk run: builds the pnpm shim env from a
// scrubbed env (HOME, USER, LANG, TMPDIR, PATH only), then asks a shell to
// resolve `pnpm` and print its version. Details go to stderr; stdout gets one
// line, `PASS` (resolved and printed 9.15.9) or `FAIL 1`. Writes only the new
// shim dir; installs nothing; no network by design (corepack may use its cache).
import { spawnSync } from 'node:child_process';

import { PNPM_VERSION, withPnpmShim } from './lib/desk-run.mjs';

const KEEP = ['HOME', 'USER', 'LANG', 'TMPDIR', 'PATH'];

export function scrubbedEnv(env) {
  const next = {};
  for (const key of KEEP) {
    if (env[key] !== undefined) {
      next[key] = env[key];
    }
  }
  return next;
}

function main() {
  const env = withPnpmShim(scrubbedEnv(process.env));
  const result = spawnSync('sh', ['-c', 'command -v pnpm && pnpm --version'], {
    env,
    encoding: 'utf8',
  });
  process.stderr.write(`${result.stdout ?? ''}${result.stderr ?? ''}\n`);
  const lines = (result.stdout ?? '').trim().split('\n');
  const ok = result.status === 0 && lines.at(-1) === PNPM_VERSION;
  process.stdout.write(ok ? 'PASS\n' : 'FAIL 1\n');
  process.exitCode = ok ? 0 : 1;
}

main();
