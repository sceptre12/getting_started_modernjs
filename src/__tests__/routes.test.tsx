import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from '@modern-js/runtime/router';
import { describe, expect, it, vi } from 'vitest';

import { SHARED_INSTANCE_ID, getCounter } from '@funglr/shared';
import Layout from '../routes/layout';
import Index from '../routes/page';
import Probe from '../routes/.__probe/page';

const loadRemote = vi.hoisted(() => vi.fn());
vi.mock('@module-federation/enhanced/runtime', () => ({ loadRemote }));

loadRemote.mockImplementation(async (id: string) => ({
  default: () => <p data-testid="loaded">{`loaded ${id}`}</p>,
}));

describe('shell layout', () => {
  it('links home and renders the matched child route', () => {
    render(
      <MemoryRouter initialEntries={['/child']}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/child" element={<p>child body</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    const link = screen.getByText('Funglr shell').closest('a');
    expect(link?.getAttribute('href')).toBe('/');
    expect(screen.getByText('child body')).toBeTruthy();
  });
});

describe('shell home page', () => {
  it('shows the fallback, then mfe_entry/Home', async () => {
    render(<Index />);
    expect(screen.getByText('loading mfe_entry/Home')).toBeTruthy();
    expect(await screen.findByText('loaded mfe_entry/Home')).toBeTruthy();
    expect(loadRemote).toHaveBeenCalledWith('mfe_entry/Home');
  });
});

describe('probe page', () => {
  it('shows the shared counter and instance id and increments on click', async () => {
    render(<Probe />);
    expect(screen.getByText('loading remotes')).toBeTruthy();
    expect(screen.getByRole('heading').textContent).toBe('probe');
    expect(screen.getByTestId('shell-instance').textContent).toBe(
      SHARED_INSTANCE_ID,
    );
    const before = getCounter();
    expect(screen.getByTestId('shell-counter').textContent).toBe(
      String(before),
    );
    act(() => {
      fireEvent.click(
        screen.getByRole('button', { name: 'increment shared counter' }),
      );
    });
    expect(getCounter()).toBe(before + 1);
    expect(screen.getByTestId('shell-counter').textContent).toBe(
      String(before + 1),
    );
    expect(await screen.findByText('loaded mfe_entry/Home')).toBeTruthy();
    expect(screen.getByText('loaded mfe_compose/ComposeBar')).toBeTruthy();
    expect(loadRemote).toHaveBeenCalledWith('mfe_entry/Home');
    expect(loadRemote).toHaveBeenCalledWith('mfe_compose/ComposeBar');
  });
});
