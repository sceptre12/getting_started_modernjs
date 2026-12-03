#!/usr/bin/env node
// usage: node scripts/check-remote-entries.mjs   (cwd = repo root; run after the MFE builds)
// Browser-free check of every built mfes/*/dist/remoteEntry.js: the file is evaluated as a classic <script>
// (the way the federation runtime loads a `global` remote entry), and must define the container global named
// like the remote, with `init` and `get`; every exposed module of its mf-manifest.json must then resolve
// through `get` (its chunks are loaded from dist by a small script-tag emulation).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { portOf } from './ports.mjs';
import { REMOTE_NAMES } from './remotes.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function browserContext(name, dist) {
  const origin = `http://localhost:${portOf(name)}`;
  const pending = [];
  const scripts = [];
  const runScript = (src, element) => {
    const url = new URL(src, `${origin}/`);
    const file = path.join(dist, decodeURIComponent(url.pathname));
    const job = fs.promises
      .readFile(file, 'utf8')
      .then(code => {
        context.document.currentScript = { src: url.href, tagName: 'SCRIPT' };
        vm.runInContext(code, context, { filename: file });
        context.document.currentScript = null;
        element.onload?.({ type: 'load', target: element });
      })
      .catch(error => {
        context.document.currentScript = null;
        element.onerror?.({ type: 'error', target: element, error });
      });
    pending.push(job);
  };
  const element = tagName => ({
    tagName: tagName.toUpperCase(),
    attributes: {},
    setAttribute(key, value) {
      this.attributes[key] = value;
    },
    getAttribute(key) {
      return this.attributes[key] ?? null;
    },
    removeAttribute(key) {
      delete this.attributes[key];
    },
    parentNode: null,
  });
  const document = {
    currentScript: null,
    baseURI: `${origin}/`,
    createElement: element,
    getElementsByTagName: () => scripts,
    querySelectorAll: () => scripts,
    querySelector: () => null,
    head: {
      appendChild(node) {
        scripts.push(node);
        node.parentNode = this;
        if (node.tagName === 'SCRIPT' && node.src) runScript(node.src, node);
        return node;
      },
      removeChild() {},
    },
  };
  document.body = document.head;
  const sandbox = {
    document,
    location: new URL(`${origin}/`),
    navigator: { userAgent: 'node' },
    // the federation runtime logs its (expected) failed preloads of sibling remotes: keep them out of the build log
    console: { log() {}, info() {}, debug() {}, warn() {}, error() {} },
    setTimeout,
    clearTimeout,
    URL,
    Promise,
    fetch: () => Promise.reject(new Error('no network in the entry check')),
  };
  const context = vm.createContext(sandbox);
  context.self = context.window = context.globalThis = context;
  document.defaultView = context;
  return { context, settle: () => Promise.allSettled(pending) };
}

export async function checkRemoteEntry(name, dist) {
  const problems = [];
  const entryFile = path.join(dist, 'remoteEntry.js');
  const manifestFile = path.join(dist, 'mf-manifest.json');
  if (!fs.existsSync(entryFile)) return [`${entryFile} is missing`];
  if (!fs.existsSync(manifestFile)) return [`${manifestFile} is missing`];
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  const expected = (manifest.exposes ?? []).map(item => item.path);
  if (expected.length === 0) problems.push('mf-manifest.json lists no exposes');
  const { context, settle } = browserContext(name, dist);
  try {
    context.document.currentScript = {
      src: `http://localhost:${portOf(name)}/remoteEntry.js`,
      tagName: 'SCRIPT',
    };
    vm.runInContext(fs.readFileSync(entryFile, 'utf8'), context, {
      filename: entryFile,
    });
    context.document.currentScript = null;
  } catch (error) {
    return [...problems, `remoteEntry.js threw on evaluation: ${String(error.stack).split('\n').slice(-4).join(' | ').slice(-600)}`];
  }
  const container = context[name];
  if (
    !container ||
    typeof container.init !== 'function' ||
    typeof container.get !== 'function'
  ) {
    return [
      ...problems,
      `remoteEntry.js evaluated alone does not define a container "${name}" with init and get (global is ${typeof container}); a browser loading it as the federation runtime does would fail with RUNTIME-001`,
    ];
  }
  try {
    await Promise.race([
      Promise.resolve(container.init({})),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('init timed out')), 10000),
      ),
    ]);
  } catch (error) {
    return [...problems, `container.init failed: ${error}`];
  }
  for (const exposed of expected) {
    try {
      const factory = await Promise.race([
        container.get(exposed),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('get timed out')), 10000),
        ),
      ]);
      if (typeof factory !== 'function') {
        problems.push(`get(${exposed}) did not yield a module factory`);
      }
    } catch (error) {
      problems.push(`get(${exposed}) failed: ${error}`);
    }
  }
  await settle();
  return problems;
}

async function main() {
  let failed = false;
  for (const name of REMOTE_NAMES) {
    const dist = path.join(root, 'mfes', name.slice(4), 'dist');
    const problems = await checkRemoteEntry(name, dist);
    if (problems.length > 0) {
      failed = true;
      console.error(`FAIL ${name}`);
      problems.forEach(problem => console.error(`  ${problem}`));
    } else {
      console.log(`ok ${name}: container with init/get, exposes resolve`);
    }
  }
  process.exit(failed ? 1 : 0);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  void main();
}
