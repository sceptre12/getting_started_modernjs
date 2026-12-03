// @vitest-environment node
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

function get(port: number, url: string): Promise<number> {
  return new Promise((resolve, reject) => {
    http
      .get({ host: '127.0.0.1', port, path: url }, res => {
        res.resume();
        res.on('end', () => resolve(res.statusCode ?? 0));
      })
      .on('error', reject);
  });
}

describe('serve-dist', () => {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'serve-dist-'));
  fs.mkdirSync(path.join(dist, 'html', 'main'), { recursive: true });
  fs.writeFileSync(
    path.join(dist, 'html', 'main', 'index.html'),
    '<html></html>',
  );
  let server: http.Server | undefined;

  afterAll(() => {
    server?.close();
  });

  it('answers 400 to a malformed escape and keeps serving', async () => {
    process.env.FUNGLR_PORT_BASE = '47310';
    const modulePath = '../../scripts/serve-dist.mjs';
    const { serveDist } = (await import(modulePath)) as {
      serveDist: (host: string, distDir: string) => http.Server;
    };
    server = serveDist('shell', dist);
    await new Promise(resolve => server?.once('listening', resolve));
    expect(await get(47310, '/%zz')).toBe(400);
    expect(await get(47310, '/compose/text')).toBe(200);
  });
});
