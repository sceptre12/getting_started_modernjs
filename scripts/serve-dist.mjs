#!/usr/bin/env node
// Serves a built Modern.js app (dist/) on its FUNGLR_PORT_BASE port: static files with CORS, and the
// app HTML for every extensionless path (history fallback on direct load and refresh).
// usage: node scripts/serve-dist.mjs <host name> [dist dir]   (cwd = the package that owns dist/)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { URL, fileURLToPath } from 'node:url';
import { portOf } from './ports.mjs';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function appHtml(dist) {
  const html = path.join(dist, 'html');
  const entries = fs.existsSync(html) ? fs.readdirSync(html) : [];
  const name = entries.includes('main') ? 'main' : entries[0];
  if (!name) {
    throw new Error(`no built app HTML under ${html}: run the build first`);
  }
  return path.join(html, name, 'index.html');
}

export function serveDist(host, distDir = 'dist') {
  const dist = path.resolve(distDir);
  const html = appHtml(dist);
  const server = http.createServer((req, res) => {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    let decoded;
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      res
        .writeHead(400, { 'Access-Control-Allow-Origin': '*' })
        .end('bad request');
      return;
    }
    let file = path.join(dist, decoded);
    const inside = file === dist || file.startsWith(dist + path.sep);
    const isFile = inside && fs.existsSync(file) && fs.statSync(file).isFile();
    if (!isFile) {
      if (path.extname(pathname) !== '') {
        res
          .writeHead(404, { 'Access-Control-Allow-Origin': '*' })
          .end('not found');
        return;
      }
      file = html;
    }
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-cache',
    });
    const stream = fs.createReadStream(file);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  });
  const port = portOf(host);
  server.listen(port, () =>
    console.log(`${host}: serving ${dist} on http://localhost:${port}`),
  );
  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  serveDist(process.argv[2], process.argv[3]);
}
