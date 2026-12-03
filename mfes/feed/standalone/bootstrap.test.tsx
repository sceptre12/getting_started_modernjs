import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./routes', () => ({
  StandaloneRoutes: () => <p data-testid="routes-mounted">routes mounted</p>,
}));

describe('mfe_feed standalone bootstrap', () => {
  beforeEach(() => {
    vi.resetModules();
    document.body.innerHTML = '<div id="root"></div>';
  });

  it('mounts StandaloneRoutes into #root inside a router', async () => {
    await import('./bootstrap');
    const mounted = await screen.findByTestId('routes-mounted');
    expect(document.getElementById('root')?.contains(mounted)).toBe(true);
  });
});
