// Starts the host and/or remotes from their own dist folders on the ports of
// contracts/ports.md PT-1 (never builds, never serves a source tree: PT-2).
import { existsSync } from 'node:fs';

import { startStaticServer } from './static-server.mjs';
import {
  REMOTES,
  REPO_ROOT,
  distDir,
  indexFile,
  lanePort,
} from './stack-config.mjs';

export const ALL_NAMES = ['host', ...REMOTES.map(item => item.name)];

export async function startStack({
  root = REPO_ROOT,
  bases,
  names = ALL_NAMES,
}) {
  for (const name of names) {
    const dist = distDir(root, name);
    if (!existsSync(dist)) {
      throw new Error(
        `dist missing for ${name}: ${dist} (run pnpm build first)`,
      );
    }
  }
  const started = new Map();
  const stop = async () => {
    await Promise.all([...started.values()].map(server => server.close()));
    started.clear();
  };
  try {
    for (const name of names) {
      const dist = distDir(root, name);
      const server = await startStaticServer({
        root: dist,
        indexPath: indexFile(dist),
        port: lanePort(bases, name),
      });
      started.set(name, server);
    }
  } catch (error) {
    await stop();
    throw error;
  }
  return {
    servers: started,
    url: name => `http://localhost:${lanePort(bases, name)}`,
    stopOne: async name => {
      await started.get(name)?.close();
      started.delete(name);
    },
    stop,
  };
}
