// Facts about the build output that several scripts and tests share.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

import {
  REMOTES,
  REPO_ROOT,
  distDir,
  indexFile,
  remoteEntryPath,
  remotePort,
} from './stack-config.mjs';

// MF-1: the grader counts MFEs from these files; the host is never counted.
export function remoteEntries(root = REPO_ROOT) {
  return REMOTES.filter(item => existsSync(remoteEntryPath(root, item.name)));
}

export function countMfes(root = REPO_ROOT) {
  return remoteEntries(root).length;
}

function jsFiles(dir) {
  if (!existsSync(dir)) {
    return [];
  }
  return readdirSync(dir).flatMap(entry => {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      return jsFiles(full);
    }
    return full.endsWith('.js') ? [full] : [];
  });
}

function hostText(root) {
  return jsFiles(distDir(root, 'host'))
    .map(file => readFileSync(file, 'utf8'))
    .join('\n');
}

// TC-11: remote URLs are baked at build time. Returns the remotes whose URL
// for this serve base is NOT found in the host build (empty list = match).
export function remotesMissingFromHost(root, bases) {
  const text = hostText(root);
  return REMOTES.filter(
    item =>
      !text.includes(
        `http://localhost:${remotePort(
          bases,
          item.name,
        )}/static/remoteEntry.js`,
      ),
  ).map(item => item.name);
}

export function buildIsPresent(root) {
  return (
    Boolean(indexFile(distDir(root, 'host'))) &&
    REMOTES.every(item => existsSync(remoteEntryPath(root, item.name)))
  );
}
