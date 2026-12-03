#!/usr/bin/env node
// usage: node scripts/run-composed.mjs serve|dev   (cwd = repo root)
//   serve: the composed production build: shell on FUNGLR_PORT_BASE, the six remote builds on base+1..base+6
//   dev:   the shell and the six MFE dev servers on the same ports
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { REMOTE_NAMES } from './remotes.mjs';
import { serveDist } from './serve-dist.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mode = process.argv[2];

if (mode === 'serve') {
  const targets = [
    ['shell', 'dist'],
    ...REMOTE_NAMES.map(name => [name, `mfes/${name.slice(4)}/dist`]),
  ];
  const missing = targets.filter(
    ([, dir]) => !fs.existsSync(path.join(root, dir)),
  );
  if (missing.length > 0) {
    console.error(
      `no build output for: ${missing
        .map(([name]) => name)
        .join(', ')}; run "pnpm build" first`,
    );
    process.exit(1);
  }
  targets.forEach(([name, dir]) => serveDist(name, path.join(root, dir)));
} else if (mode === 'dev') {
  const packages = REMOTE_NAMES.map(name => [
    '--filter',
    `@funglr/mfe-${name.slice(4)}`,
  ]);
  const children = [
    spawn('pnpm', ['exec', 'modern', 'dev'], { cwd: root, stdio: 'inherit' }),
    ...packages.map(filter =>
      spawn('pnpm', [...filter, 'dev'], { cwd: root, stdio: 'inherit' }),
    ),
  ];
  const stop = () => children.forEach(child => child.kill());
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
} else {
  console.error('usage: node scripts/run-composed.mjs serve|dev');
  process.exit(2);
}
