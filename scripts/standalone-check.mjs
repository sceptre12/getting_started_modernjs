// `node scripts/standalone-check.mjs <mfe>`: serves that MFE and its MF-6
// siblings from dist on FUNGLR_SERVE_PORT_BASE, GETs `/` for 200, stops the
// servers and prints one `PASS` or `FAIL <n>` line. Builds a missing sibling
// dist first. Refuses to run when FUNGLR_SERVE_PORT_BASE is unset.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

import { startStack } from './lib/serve-stack.mjs';
import {
  CLOSURE,
  REMOTES,
  REPO_ROOT,
  remoteEntryPath,
  resolveBases,
} from './lib/stack-config.mjs';

const HTTP_OK = 200;

function finish(failures, reason) {
  if (reason) {
    process.stderr.write(`${reason}\n`);
  }
  process.stdout.write(failures === 0 ? 'PASS\n' : `FAIL ${failures}\n`);
  process.exitCode = failures === 0 ? 0 : 1;
}

function buildMissing(names) {
  for (const name of names) {
    if (existsSync(remoteEntryPath(REPO_ROOT, name))) {
      continue;
    }
    process.stderr.write(`building missing dist: ${name}\n`);
    const result = spawnSync(
      'pnpm',
      ['--filter', `@funglr/mfe-${name}`, 'build'],
      { cwd: REPO_ROOT, env: process.env, stdio: ['ignore', 2, 2] },
    );
    if (result.status !== 0) {
      return `build of ${name} failed`;
    }
  }
  return null;
}

async function get(url) {
  try {
    return (await fetch(url)).status;
  } catch {
    return 0;
  }
}

async function main() {
  const mfe = process.argv[2];
  if (!REMOTES.some(item => item.name === mfe)) {
    return finish(
      1,
      `usage: standalone-check.mjs <${REMOTES.map(i => i.name).join('|')}>`,
    );
  }
  if (!process.env.FUNGLR_SERVE_PORT_BASE) {
    return finish(
      1,
      'FUNGLR_SERVE_PORT_BASE is unset: refusing to run (use a lane base)',
    );
  }
  const names = [mfe, ...CLOSURE[mfe]];
  const buildError = buildMissing(names);
  if (buildError) {
    return finish(1, buildError);
  }
  const stack = await startStack({ bases: resolveBases(), names });
  let failures = 0;
  try {
    const status = await get(`${stack.url(mfe)}/`);
    if (status !== HTTP_OK) {
      failures += 1;
      process.stderr.write(`GET ${stack.url(mfe)}/ -> ${status}\n`);
    }
    for (const sibling of CLOSURE[mfe]) {
      const entry = `${stack.url(sibling)}/static/remoteEntry.js`;
      const siblingStatus = await get(entry);
      if (siblingStatus !== HTTP_OK) {
        failures += 1;
        process.stderr.write(`GET ${entry} -> ${siblingStatus}\n`);
      }
    }
  } finally {
    await stack.stop();
  }
  return finish(failures);
}

main().catch(error => finish(1, `standalone-check failed: ${error.message}`));
