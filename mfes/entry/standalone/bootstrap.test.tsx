import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// The stub reads the router location, so it renders only inside the BrowserRouter of bootstrap.tsx.
vi.mock('./routes', async () => {
  const { useLocation } = await import('@modern-js/runtime/router');
  return {
    StandaloneRoutes: () => (
      <p data-testid="routes-mounted">{useLocation().pathname}</p>
    ),
  };
});

describe('mfe_entry standalone entry', () => {
  beforeEach(() => {
    vi.resetModules();
    document.body.innerHTML = '<div id="root"></div>';
  });

  it('index loads bootstrap, which mounts StandaloneRoutes into #root inside a router', async () => {
    await import('./index');
    const mounted = await screen.findByTestId('routes-mounted', undefined, {
      timeout: 5000,
    });
    expect(document.getElementById('root')?.contains(mounted)).toBe(true);
    expect(mounted.textContent).toBe('/');
  }, 10000);
});
