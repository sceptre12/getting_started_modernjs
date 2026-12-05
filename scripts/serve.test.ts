import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startStack } from './lib/serve-stack.mjs';
import { REMOTES, remotePort, resolveBases } from './lib/stack-config.mjs';

const bases = resolveBases();
let stack: Awaited<ReturnType<typeof startStack>>;

beforeAll(async () => {
  stack = await startStack({ bases });
});

afterAll(async () => {
  await stack.stop();
});

async function status(url: string): Promise<number> {
  try {
    return (await fetch(url)).status;
  } catch {
    return 0;
  }
}

describe('composed serve (PT-2, PT-3, RT-5)', () => {
  it('answers 200 with html on the host serve port via localhost', async () => {
    const response = await fetch(`${stack.url('host')}/`);
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('<html');
  });

  it('answers on 127.0.0.1 and, when bound, on ::1', async () => {
    const port = bases.serve;
    expect(await status(`http://127.0.0.1:${port}/`)).toBe(200);
    if (stack.servers.get('host')?.families.includes('::1')) {
      expect(await status(`http://[::1]:${port}/`)).toBe(200);
    }
  });

  it('answers a deep link with the host index and status 200', async () => {
    const root = await (await fetch(`${stack.url('host')}/`)).text();
    const deep = await fetch(`${stack.url('host')}/user/abc`);
    expect(deep.status).toBe(200);
    expect(await deep.text()).toBe(root);
  });

  it.each(REMOTES.map(item => item.name))(
    'serves the remote entry of %s with CORS *',
    async name => {
      const response = await fetch(`${stack.url(name)}/static/remoteEntry.js`);
      expect(response.status).toBe(200);
      expect(response.headers.get('access-control-allow-origin')).toBe('*');
    },
  );

  it('answers a missing build asset with 404, not the index', async () => {
    expect(await status(`${stack.url('host')}/static/missing.js`)).toBe(404);
  });

  it('keeps serving the host when mfe_auth is stopped', async () => {
    await stack.stopOne('auth');
    expect(
      await status(
        `http://localhost:${remotePort(bases, 'auth')}/static/remoteEntry.js`,
      ),
    ).toBe(0);
    expect(await status(`${stack.url('host')}/login`)).toBe(200);
    // The rendered half (failure text AN-5, nav and footer) needs a browser:
    // scripts/browser-mount-check.mjs, run by the desk (architecture OD-1).
  });
});
