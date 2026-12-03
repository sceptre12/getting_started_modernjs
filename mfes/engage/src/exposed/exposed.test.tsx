import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import CommentThread from './CommentThread';
import LikeButton from './LikeButton';
import ReblogButton from './ReblogButton';
import NotesCount from './NotesCount';

vi.mock('@funglr/shared', async importOriginal => {
  const { createMemoryShared } = await import('../test-support/memoryShared');
  return createMemoryShared(
    await importOriginal<typeof import('@funglr/shared')>(),
  );
});

describe('mfe_engage exposed modules', () => {
  it('renders mfe_engage/CommentThread', () => {
    const { container } = render(<CommentThread postId="p1" expanded={true} />);
    expect(
      container.querySelector('[data-remote="mfe_engage/CommentThread"]'),
    ).not.toBeNull();
  });

  it('renders mfe_engage/LikeButton', () => {
    const { container } = render(<LikeButton postId="p1" />);
    expect(
      container.querySelector('[data-remote="mfe_engage/LikeButton"]'),
    ).not.toBeNull();
  });

  it('renders mfe_engage/ReblogButton', () => {
    const { container } = render(<ReblogButton postId="p1" />);
    expect(
      container.querySelector('[data-remote="mfe_engage/ReblogButton"]'),
    ).not.toBeNull();
  });

  it('renders mfe_engage/NotesCount', () => {
    const { container } = render(<NotesCount postId="p1" />);
    expect(
      container.querySelector('[data-remote="mfe_engage/NotesCount"]'),
    ).not.toBeNull();
  });
});
