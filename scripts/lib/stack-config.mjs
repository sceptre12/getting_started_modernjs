// Port bases, MFE list and dist layout (contracts/ports.md PT-1, PT-5;
// contracts/mfe-interface.md MF-6). One module so every script agrees.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { URL, fileURLToPath } from 'node:url';

export const REPO_ROOT = fileURLToPath(new URL('../..', import.meta.url));

export const DEFAULT_DEV_BASE = 41080;
export const DEFAULT_SERVE_BASE = 41090;
export const RANGE_MIN = 41000;
export const RANGE_MAX = 41099;

// offset = port offset from the base (PT-1); remote = federation name.
export const REMOTES = [
  { name: 'auth', remote: 'mfe_auth', offset: 1 },
  { name: 'compose', remote: 'mfe_compose', offset: 2 },
  { name: 'post', remote: 'mfe_post', offset: 3 },
  { name: 'comments', remote: 'mfe_comments', offset: 4 },
  { name: 'profile', remote: 'mfe_profile', offset: 5 },
  { name: 'feed', remote: 'mfe_feed', offset: 6 },
];

// MF-6 transitive closure: what a standalone run must also serve.
export const CLOSURE = {
  auth: [],
  compose: [],
  comments: [],
  post: ['comments'],
  profile: ['post', 'comments'],
  feed: ['compose', 'post', 'comments'],
};

export function resolveBases(env = process.env) {
  const dev = Number(env.FUNGLR_DEV_PORT_BASE) || DEFAULT_DEV_BASE;
  const serve = Number(env.FUNGLR_SERVE_PORT_BASE) || DEFAULT_SERVE_BASE;
  for (const base of [dev, serve]) {
    if (!Number.isInteger(base) || base < RANGE_MIN || base + 6 > RANGE_MAX) {
      throw new Error(
        `port base ${base} (+6) is outside ${RANGE_MIN}-${RANGE_MAX} (PT-5)`,
      );
    }
  }
  return { dev, serve };
}

export function hostPort(bases) {
  return bases.serve;
}

export function remotePort(bases, name) {
  const remote = REMOTES.find(item => item.name === name);
  if (!remote) {
    throw new Error(`unknown MFE: ${name}`);
  }
  return bases.serve + remote.offset;
}

export function distDir(root, name) {
  return name === 'host'
    ? path.join(root, 'apps', 'host', 'dist')
    : path.join(root, 'mfes', name, 'dist');
}

export function remoteEntryPath(root, name) {
  return path.join(distDir(root, name), 'static', 'remoteEntry.js');
}

// Modern.js 2.x writes the SPA entry to html/main/index.html; index.html is
// the fallback layout (unmeasured, to be confirmed by the first desk build).
export function indexFile(dist) {
  const candidates = [
    path.join(dist, 'html', 'main', 'index.html'),
    path.join(dist, 'index.html'),
  ];
  return candidates.find(file => existsSync(file)) ?? null;
}

export function lanePort(bases, name) {
  return name === 'host' ? hostPort(bases) : remotePort(bases, name);
}
