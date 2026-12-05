// `pnpm serve` (PT-2): the host and the six remotes from their own dist
// folders, one command, never rebuilds. Ports from FUNGLR_SERVE_PORT_BASE.
import { startStack } from './lib/serve-stack.mjs';
import { REMOTES, resolveBases } from './lib/stack-config.mjs';

async function main() {
  const bases = resolveBases();
  const stack = await startStack({ bases });
  const lines = [`host ${stack.url('host')}`].concat(
    REMOTES.map(item => `${item.remote} ${stack.url(item.name)}`),
  );
  process.stderr.write(`${lines.join('\n')}\n`);
  // One machine-readable line for wrappers that wait on it.
  process.stdout.write(`SERVE READY ${stack.url('host')}\n`);
  const shutdown = async () => {
    await stack.stop();
    process.exitCode = 0;
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch(error => {
  process.stderr.write(`serve failed: ${error.message}\n`);
  process.exitCode = 1;
});
