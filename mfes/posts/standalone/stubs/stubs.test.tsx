import * as React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CommentThread from './CommentThread';
import NotesCount from './NotesCount';

vi.mock('@funglr/shared', () => ({
  notesCount: async (id: string) => (id === 'p1' ? 3 : 7),
  listComments: async (id: string) => [{ id: `c-${id}`, body: `on ${id}` }],
  // same contract as the real useStore: reload when the table list or a dep changes
  useStore: <T,>(
    stores: string[],
    loader: () => Promise<T>,
    deps: readonly unknown[] = [],
  ) => {
    const [v, setV] = React.useState<T | undefined>(undefined);
    React.useEffect(() => {
      let alive = true;
      loader().then(next => {
        if (alive) {
          setV(next);
        }
      });
      return () => {
        alive = false;
      };
    }, [stores.join(','), ...deps]);
    return v;
  },
}));

describe('standalone stubs follow their postId', () => {
  afterEach(cleanup);

  it('NotesCount shows the notes of the new post after a postId change', async () => {
    const { rerender } = render(<NotesCount postId="p1" />);
    expect(await screen.findByText('3 notes')).toBeTruthy();
    rerender(<NotesCount postId="p2" />);
    expect(await screen.findByText('7 notes')).toBeTruthy();
  });

  it('CommentThread shows the comments of the new post after a postId change', async () => {
    const { rerender } = render(<CommentThread postId="p1" expanded={false} />);
    expect(await screen.findByText('on p1')).toBeTruthy();
    rerender(<CommentThread postId="p2" expanded={false} />);
    expect(await screen.findByText('on p2')).toBeTruthy();
    expect(screen.queryByText('on p1')).toBeNull();
  });
});
