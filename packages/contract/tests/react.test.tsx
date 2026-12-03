import { describe, expect, it } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import {
  REMOTE_FAILED_TEXT,
  RemoteBoundary,
  countByIndex,
  put,
  useLiveQuery,
} from '../src';

function LikeCount({ postId }: { postId: string }) {
  const n = useLiveQuery(
    ['likes'],
    () => countByIndex('likes', 'postId', postId),
    [postId],
  );
  return <p>likes={n === undefined ? '...' : n}</p>;
}

function Switcher() {
  const [postId, setPostId] = useState('p-live-1');
  return (
    <>
      <LikeCount postId={postId} />
      <button type="button" onClick={() => setPostId('p-live-2')}>
        switch
      </button>
    </>
  );
}

const like = (postId: string, userId: string) => ({
  id: `${postId}:${userId}`,
  postId,
  userId,
  createdAt: 1,
});

describe('useLiveQuery', () => {
  it('re-runs when a change names its store, and when deps change', async () => {
    render(<Switcher />);
    await screen.findByText('likes=0');
    await act(async () => {
      await put('likes', like('p-live-1', 'u1'));
    });
    await screen.findByText('likes=1');
    await act(async () => {
      await put('likes', like('p-live-1', 'u2'));
    });
    await screen.findByText('likes=2');
    await act(async () => {
      await put('likes', like('p-live-2', 'u1'));
    });
    act(() => {
      screen.getByRole('button', { name: 'switch' }).click();
    });
    await screen.findByText('likes=1');
  });
});

function Broken(): JSX.Element {
  throw new Error('remote failed');
}

describe('RemoteBoundary', () => {
  it('shows the failure text when its child throws', async () => {
    const original = console.error;
    console.error = () => undefined;
    try {
      render(
        <RemoteBoundary>
          <Broken />
        </RemoteBoundary>,
      );
      await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
      expect(screen.getByRole('alert').textContent).toBe(REMOTE_FAILED_TEXT);
    } finally {
      console.error = original;
    }
  });
});
