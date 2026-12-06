// Shared steps of the two desk wrappers: build when needed, start
// `scripts/serve.mjs`, run one command against it, stop it. Everything except
// the final result line goes to stderr, so a wrapper prints exactly one line.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { buildIsPresent, remotesMissingFromHost } from './build-facts.mjs';
import { REPO_ROOT, resolveBases } from './stack-config.mjs';

// Named runs have no bare `pnpm` on PATH; corepack ships with node and runs the
// version pinned in package.json `packageManager`.
export const PNPM_VERSION = '9.15.9';

// The [command, args] that runs `pnpm <args>` through corepack.
export function pnpmCommand(args) {
  return ['corepack', [`pnpm@${PNPM_VERSION}`, ...args]];
}

// Root scripts call bare `pnpm` (for example `build`), which a named run does
// not have on PATH. A shim `pnpm` in a NEW temp dir, put first on PATH for every
// child, makes those nested calls resolve. The dir is never an existing path and
// is left to the run's TMPDIR.
export function createPnpmShimDir(options = {}) {
  const base = options.tmpDir ?? os.tmpdir();
  const dir = fs.mkdtempSync(path.join(base, 'funglr-pnpm-shim-'));
  fs.writeFileSync(
    path.join(dir, 'pnpm'),
    `#!/bin/sh\nexec corepack pnpm@${PNPM_VERSION} "$@"\n`,
    { mode: 0o755 },
  );
  fs.chmodSync(path.join(dir, 'pnpm'), 0o755);
  return dir;
}

// A copy of env with the shim dir first on PATH (the old PATH stays after it).
export function withPnpmShim(env, options = {}) {
  const dir = createPnpmShimDir(options);
  return { ...env, PATH: `${dir}${path.delimiter}${env.PATH ?? ''}` };
}

const READY_MS = 60000;
const RUN_TIMEOUT_MS = 25 * 60 * 1000;

export function log(message) {
  process.stderr.write(`${message}\n`);
}

// Runs `pnpm build` (through corepack); `run` is injectable for tests.
export function runBuild(env, run = spawnSync) {
  const [command, args] = pnpmCommand(['build']);
  return run(command, args, {
    cwd: REPO_ROOT,
    env,
    stdio: ['ignore', 2, 2],
  });
}

// Builds when any dist is missing or the host bakes another port block
// (TC-11: URLs are fixed at build time). Returns true on success.
export function ensureBuild(env) {
  const bases = resolveBases(env);
  if (
    buildIsPresent(REPO_ROOT) &&
    remotesMissingFromHost(REPO_ROOT, bases).length === 0
  ) {
    return true;
  }
  log('building (dist missing or built for another port block)');
  const result = runBuild(env);
  return result.status === 0;
}

function startServe(env) {
  const child = spawn('node', [path.join(REPO_ROOT, 'scripts', 'serve.mjs')], {
    cwd: REPO_ROOT,
    env,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('serve not ready in time')),
      READY_MS,
    );
    child.stdout.on('data', chunk => {
      if (String(chunk).includes('SERVE READY')) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.once('exit', code => {
      clearTimeout(timer);
      reject(new Error(`serve exited early (code ${code})`));
    });
  });
  const stop = () =>
    new Promise(resolve => {
      if (child.exitCode !== null) {
        resolve();
        return;
      }
      child.once('exit', () => resolve());
      child.kill('SIGTERM');
    });
  const kill = () => {
    if (child.exitCode === null) {
      child.kill('SIGTERM');
    }
  };
  return { ready, stop, kill };
}

// Runs the command asynchronously (a blocking spawnSync would starve the
// signal handlers); resolves with its status and stdout. `track` receives the
// child so a signal handler can kill it.
function runCommand(command, args, env, track) {
  return new Promise(resolve => {
    const child = spawn(command, args, {
      cwd: REPO_ROOT,
      env,
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    track(child);
    let stdout = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', chunk => {
      stdout += chunk;
    });
    const timer = setTimeout(() => child.kill('SIGTERM'), RUN_TIMEOUT_MS);
    child.once('error', error => {
      clearTimeout(timer);
      log(error.message);
      resolve({ status: 1, stdout });
    });
    child.once('close', code => {
      clearTimeout(timer);
      resolve({ status: code ?? 1, stdout });
    });
  });
}

// Runs `command args` against a freshly served stack; returns its exit status.
// The server this function started is always stopped before it returns.
export async function withServe(env, command, args) {
  const serve = startServe(env);
  let running = null;
  // A signal during the run kills the server and the command, then re-raises
  // the signal so the wrapper ends by that signal; no server outlives it.
  const onSignal = signal => {
    serve.kill();
    running?.kill('SIGTERM');
    process.kill(process.pid, signal);
  };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);
  try {
    await serve.ready;
    const result = await runCommand(command, args, env, child => {
      running = child;
    });
    if (result.stdout) {
      log(result.stdout.trimEnd());
    }
    return result;
  } catch (error) {
    log(error.message);
    return { status: 1, stdout: '' };
  } finally {
    await serve.stop();
    process.off('SIGINT', onSignal);
    process.off('SIGTERM', onSignal);
  }
}

export function printResult(failures) {
  process.stdout.write(failures === 0 ? 'PASS\n' : `FAIL ${failures}\n`);
  process.exitCode = failures === 0 ? 0 : 1;
}

// The failure count a child printed on its last `FAIL <n>` line, else 1.
export function failuresFrom(stdout) {
  const match = /FAIL (\d+)\s*$/.exec(stdout.trim());
  return match ? Number(match[1]) : 1;
}

export function withoutBases(env) {
  const next = { ...env };
  delete next.FUNGLR_DEV_PORT_BASE;
  delete next.FUNGLR_SERVE_PORT_BASE;
  return next;
}

// The base env of a desk wrapper: the shim first on PATH, port bases removed.
// A wrapper calls this once, so every child it spawns inherits the shim.
export function deskBaseEnv(env, options = {}) {
  return withoutBases(withPnpmShim(env, options));
}
