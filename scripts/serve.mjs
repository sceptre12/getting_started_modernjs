// Serves the composed production build (APP=shell, default) or one MFE's
// standalone production build (APP=mfe-<name>) on one origin.
// - packages/mfe-<name>/dist is served under /mfe/<name>/
// - the APP's own dist is served at /, and every other path answers with the
//   APP's html/main/index.html (SPA fallback, status 200: deep links work)
import { URL, fileURLToPath } from 'node:url';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { MFES, PORTS } from './ports.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = process.env.APP || 'shell';
const known = ['shell', ...MFES.map(n => `mfe-${n}`)];
if (!known.includes(app)) {
  throw new Error(`APP must be one of: ${known.join(', ')} (got "${app}")`);
}
const defaultPort = app === 'shell' ? PORTS.composed : PORTS.standalone[app];
const port = Number(process.env.PORT || defaultPort);
const appDist = path.join(root, 'packages', app, 'dist');
const indexHtml = path.join(appDist, 'html/main/index.html');
if (!fs.existsSync(indexHtml)) {
  throw new Error(
    `${path.relative(root, indexHtml)} is missing: run "pnpm build" first.`,
  );
}
const OK = 200;
const BAD_REQUEST = 400;
const NOT_FOUND = 404;
const SERVER_ERROR = 500;
// A Map, so /mfe/constructor/... or /mfe/__proto__/... is just an unknown name.
const mfeDists = new Map(
  MFES.map(n => [n, path.join(root, 'packages', `mfe-${n}`, 'dist')]),
);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function send(res, file, status = OK) {
  res.writeHead(status, {
    'content-type': types[path.extname(file)] || 'application/octet-stream',
    'cache-control': 'no-cache',
  });
  fs.createReadStream(file)
    .on('error', () => res.destroy())
    .pipe(res);
}

// Resolve rel inside base; null when it escapes base (path traversal).
function inside(base, rel) {
  const f = path.resolve(base, `.${rel}`);
  return f.startsWith(base + path.sep) ? f : null;
}

function isFile(f) {
  return Boolean(f) && fs.existsSync(f) && fs.statSync(f).isFile();
}

function handle(req, res) {
  let url;
  try {
    url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    res.writeHead(BAD_REQUEST).end('bad request');
    return;
  }
  const m = url.match(/^\/mfe\/([^/]+)(\/.*)$/);
  if (m) {
    const base = mfeDists.get(m[1]);
    const f = base && inside(base, m[2]);
    if (isFile(f)) {
      send(res, f);
      return;
    }
    res.writeHead(NOT_FOUND).end('not found');
    return;
  }
  const f = inside(appDist, url);
  if (isFile(f)) {
    send(res, f);
    return;
  }
  send(res, indexHtml);
}

http
  .createServer((req, res) => {
    try {
      handle(req, res);
    } catch (error) {
      console.error(`serve: ${req.method} ${req.url} failed`, error);
      if (res.headersSent) {
        res.destroy();
      } else {
        res.writeHead(SERVER_ERROR).end('server error');
      }
    }
  })
  .listen(port, '127.0.0.1', () =>
    console.log(`serving on http://localhost:${port} (${app})`),
  );
