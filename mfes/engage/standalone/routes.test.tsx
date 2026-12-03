import { render, screen } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import { describe, expect, it, vi } from 'vitest';
import { StandaloneRoutes } from './routes';

vi.mock('@funglr/shared', async importOriginal => {
  const { createMemoryShared } = await import(
    '../src/test-support/memoryShared'
  );
  return createMemoryShared(
    await importOriginal<typeof import('@funglr/shared')>(),
  );
});

function mountAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <StandaloneRoutes />
    </MemoryRouter>,
  );
}

describe('mfe_engage standalone host', () => {
  it('seeds one post and mounts the four modules for it', async () => {
    const { container } = mountAt('/');
    await screen.findByRole('button', { name: 'Like' });
    const mounted = ['CommentThread', 'LikeButton', 'NotesCount'].map(name =>
      container.querySelector(`[data-remote="mfe_engage/${name}"]`),
    );
    expect(mounted.every(el => el !== null)).toBe(true);
    const ids = new Set(mounted.map(el => el?.getAttribute('data-postid')));
    expect(ids.size).toBe(1);
    expect(screen.getByText('0 notes')).not.toBeNull();
  });

  it('seeds the post once across mounts', async () => {
    const first = mountAt('/');
    await screen.findAllByText('0 notes');
    const id = first.container
      .querySelector('[data-remote="mfe_engage/NotesCount"]')
      ?.getAttribute('data-postid');
    first.unmount();
    const second = mountAt('/');
    await screen.findAllByText('0 notes');
    expect(
      second.container
        .querySelector('[data-remote="mfe_engage/NotesCount"]')
        ?.getAttribute('data-postid'),
    ).toBe(id);
  });

  it('renders nothing for an unknown path', () => {
    const { container } = mountAt('/no-such-route');
    expect(container.textContent).toBe('');
  });
});
