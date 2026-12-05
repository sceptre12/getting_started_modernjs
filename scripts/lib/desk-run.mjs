// Shared steps of the two desk wrappers: build when needed, start
// `scripts/serve.mjs`, run one command against it, stop it. Everything except
// the final result line goes to stderr, so a wrapper prints exactly one line.
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';

import { buildIsPresent, remotesMissingFromHost } from './build-facts.mjs';
import { REPO_ROOT, resolveBases } from './stack-config.mjs';

const READY_MS = 60000;
const MAX_BUFFER = 64 * 1024 * 1024;
const RUN_TIMEOUT_MS = 25 * 60 * 1000;

export function log(message) {
  process.stderr.write(`${message}\n`);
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
  const result = spawnSync('pnpm', ['build'], {
    cwd: REPO_ROOT,
    env,
    stdio: ['ignore', 2, 2],
  });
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
  return { ready, stop };
}

// Runs `command args` against a freshly served stack; returns its exit status.
// The server this function started is always stopped before it returns.
export async function withServe(env, command, args) {
  const serve = startServe(env);
  const onSignal = () => {
    serve.stop().then(() => {
      process.exitCode = 1;
    });
  };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);
  try {
    await serve.ready;
    const result = spawnSync(command, args, {
      cwd: REPO_ROOT,
      env,
      stdio: ['ignore', 'pipe', 'inherit'],
      encoding: 'utf8',
      maxBuffer: MAX_BUFFER,
      timeout: RUN_TIMEOUT_MS,
    });
    if (result.stdout) {
      log(result.stdout.trimEnd());
    }
    return { status: result.status ?? 1, stdout: result.stdout ?? '' };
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
