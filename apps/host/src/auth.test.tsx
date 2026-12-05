import '@testing-library/jest-dom/vitest';
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getSession, setSession } from '@funglr/shared';
import { renderAt } from './test-utils';

vi.mock('./remote-loaders', () => ({ remoteLoaders: {} }));

vi.mock('@funglr/shared', async importOriginal => {
  const actual = await importOriginal<typeof import('@funglr/shared')>();
  return {
    ...actual,
    getUser: vi.fn(() => Promise.reject(new Error('storage down'))),
  };
});

describe('auth lookup failure (RT-3)', () => {
  it('a rejecting getUser shows the logged-out shell and keeps the session', async () => {
    const error = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    setSession('someone');
    renderAt('/home');
    expect(
      await screen.findByRole('link', { name: 'Login' }),
    ).toBeInTheDocument();
    expect(getSession()).not.toBeNull();
    expect(
      error.mock.calls.some(call => String(call[0]).includes('getUser')),
    ).toBe(true);
    error.mockRestore();
  });
});
