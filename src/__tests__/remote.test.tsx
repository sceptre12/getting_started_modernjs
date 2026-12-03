import { Component, Suspense } from 'react';
import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { lazyRemote } from '../remote';

const loadRemote = vi.hoisted(() => vi.fn());
vi.mock('@module-federation/enhanced/runtime', () => ({ loadRemote }));

interface BoundaryState {
  error: Error | null;
}

class Boundary extends Component<{ children: ReactNode }, BoundaryState> {
  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  state: BoundaryState = { error: null };

  render() {
    return this.state.error ? (
      <p data-testid="error">{this.state.error.message}</p>
    ) : (
      this.props.children
    );
  }
}

describe('lazyRemote', () => {
  beforeEach(() => {
    loadRemote.mockReset();
  });

  it('loads the remote module by id and renders its default export', async () => {
    loadRemote.mockResolvedValue({ default: () => <p>remote body</p> });
    const Remote = lazyRemote('mfe_x/Thing');
    render(
      <Suspense fallback={<p>waiting</p>}>
        <Remote />
      </Suspense>,
    );
    expect(screen.getByText('waiting')).toBeTruthy();
    expect(await screen.findByText('remote body')).toBeTruthy();
    expect(loadRemote).toHaveBeenCalledWith('mfe_x/Thing');
  });

  it('throws a named error when the remote does not load', async () => {
    loadRemote.mockResolvedValue(null);
    const errorLog = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const Remote = lazyRemote('mfe_x/Missing');
    render(
      <Boundary>
        <Suspense fallback={<p>waiting</p>}>
          <Remote />
        </Suspense>
      </Boundary>,
    );
    const error = await screen.findByTestId('error');
    expect(error.textContent).toBe('remote module mfe_x/Missing did not load');
    errorLog.mockRestore();
  });
});
