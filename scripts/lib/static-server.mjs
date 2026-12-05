// Minimal static server for a dist folder (contracts/ports.md PT-3): CORS `*`
// on every response, SPA fallback to the index for non-file paths, bound on
// both loopback families (127.0.0.1 and ::1) so `localhost` answers on each.
import { createReadStream, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { URL } from 'node:url';

const HTTP_OK = 200;
const HTTP_NO_CONTENT = 204;
const HTTP_BAD_REQUEST = 400;
const HTTP_FORBIDDEN = 403;
const HTTP_NOT_FOUND = 404;
const HTTP_METHOD_NOT_ALLOWED = 405;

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
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

function fileIfExists(file) {
  try {
    return statSync(file).isFile() ? file : null;
  } catch {
    return null;
  }
}

function send(res, status, headers, file, method) {
  res.writeHead(status, headers);
  if (!file || method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(file).pipe(res);
}

export function createHandler({ root, indexPath }) {
  const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': '*',
  };
  return (req, res) => {
    const method = req.method ?? 'GET';
    if (method === 'OPTIONS') {
      send(res, HTTP_NO_CONTENT, cors, null, method);
      return;
    }
    if (method !== 'GET' && method !== 'HEAD') {
      send(res, HTTP_METHOD_NOT_ALLOWED, cors, null, method);
      return;
    }
    let pathname;
    try {
      pathname = decodeURIComponent(
        new URL(req.url ?? '/', 'http://x').pathname,
      );
    } catch {
      send(res, HTTP_BAD_REQUEST, cors, null, method);
      return;
    }
    const target = path.join(root, path.normalize(pathname));
    if (target !== root && !target.startsWith(root + path.sep)) {
      send(res, HTTP_FORBIDDEN, cors, null, method);
      return;
    }
    const file = fileIfExists(target);
    if (file) {
      const type = TYPES[path.extname(file)] ?? 'application/octet-stream';
      send(res, HTTP_OK, { ...cors, 'Content-Type': type }, file, method);
      return;
    }
    // A missing build asset is a real 404; every other path is a deep link.
    if (pathname.startsWith('/static/') || !indexPath) {
      send(res, HTTP_NOT_FOUND, cors, null, method);
      return;
    }
    send(
      res,
      HTTP_OK,
      { ...cors, 'Content-Type': TYPES['.html'] },
      indexPath,
      method,
    );
  };
}

function listenOn(server, port, host) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen({ port, host }, () => {
      server.off('error', reject);
      resolve();
    });
  });
}

function closeServer(server) {
  return new Promise(resolve => {
    server.close(() => resolve());
    server.closeAllConnections?.();
  });
}

export async function startStaticServer({ root, indexPath, port }) {
  const handler = createHandler({ root, indexPath });
  const servers = [http.createServer(handler)];
  await listenOn(servers[0], port, '127.0.0.1');
  const families = ['127.0.0.1'];
  const v6 = http.createServer(handler);
  try {
    await listenOn(v6, port, '::1');
    servers.push(v6);
    families.push('::1');
  } catch (error) {
    if (error.code !== 'EADDRNOTAVAIL' && error.code !== 'EAFNOSUPPORT') {
      await closeServer(servers[0]);
      throw error;
    }
  }
  return {
    port,
    families,
    close: () => Promise.all(servers.map(closeServer)),
  };
}
