import { beforeEach, describe, expect, it, vi } from 'vitest';

async function freshShared() {
  vi.resetModules();
  return import('./index');
}

describe('@funglr/shared counter behaviour', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('starts at 0', async () => {
    const shared = await freshShared();
    expect(shared.getCounter()).toBe(0);
  });

  it('incrementCounter returns the new value', async () => {
    const shared = await freshShared();
    expect(shared.incrementCounter()).toBe(1);
    expect(shared.incrementCounter()).toBe(2);
    expect(shared.getCounter()).toBe(2);
  });

  it('notifies a subscriber on increment and stops after unsubscribe', async () => {
    const shared = await freshShared();
    const listener = vi.fn();
    const unsubscribe = shared.subscribeCounter(listener);
    shared.incrementCounter();
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    shared.incrementCounter();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('exports a SHARED_INSTANCE_ID that is a non-empty base-36 token', async () => {
    const shared = await freshShared();
    expect(shared.SHARED_INSTANCE_ID).toMatch(/^[a-z0-9]+$/);
    expect(shared.SHARED_INSTANCE_ID).not.toBe('0');
  });

  it('keeps one id per loaded copy of the module', async () => {
    const shared = await freshShared();
    const again = await import('./index');
    expect(again.SHARED_INSTANCE_ID).toBe(shared.SHARED_INSTANCE_ID);
  });

  it('exposes the public API from the index', async () => {
    const shared = await freshShared();
    expect(Object.keys(shared)).toEqual(
      expect.arrayContaining([
        'SHARED_INSTANCE_ID',
        'getCounter',
        'incrementCounter',
        'subscribeCounter',
        'useCounter',
      ]),
    );
    expect(typeof shared.subscribeCounter).toBe('function');
  });
});
