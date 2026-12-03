import { describe, expect, it, vi } from 'vitest';

const loaded = vi.hoisted(() => vi.fn());
vi.mock('./bootstrap', () => {
  loaded();
  return {};
});

describe('mfe_posts standalone index', () => {
  it('loads the bootstrap module', async () => {
    await import('./index');
    await vi.waitFor(() => expect(loaded).toHaveBeenCalledTimes(1));
  });
});
