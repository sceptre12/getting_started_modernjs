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

describe('mfe_engage exposed props passthrough', () => {
  it('CommentThread passes postId and expanded', () => {
    const { container } = render(<CommentThread postId="p7" expanded={true} />);
    const el = container.querySelector(
      '[data-remote="mfe_engage/CommentThread"]',
    );
    expect(el?.getAttribute('data-postid')).toBe('p7');
    expect(el?.getAttribute('data-expanded')).toBe('true');
  });

  it('CommentThread passes expanded=false as "false"', () => {
    const { container } = render(
      <CommentThread postId="p7" expanded={false} />,
    );
    const el = container.querySelector(
      '[data-remote="mfe_engage/CommentThread"]',
    );
    expect(el?.getAttribute('data-expanded')).toBe('false');
  });

  it.each([
    ['LikeButton', LikeButton],
    ['ReblogButton', ReblogButton],
    ['NotesCount', NotesCount],
  ])('%s passes postId', (name, Component) => {
    const { container } = render(<Component postId="p9" />);
    const el = container.querySelector(`[data-remote="mfe_engage/${name}"]`);
    expect(el?.getAttribute('data-postid')).toBe('p9');
  });
});
