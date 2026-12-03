import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import {
  endSession,
  getAllByIndex,
  put,
  startSession,
  tx,
  getAll,
  del,
  type Comment,
  type StoreName,
} from '@funglr/contract';
import CommentThread from '../src/exposed/CommentThread';

const user = (id: string, firstName: string) => ({
  id,
  firstName,
  lastName: 'Tester',
  email: `${id}@t.t`,
  salt: 's',
  passwordHash: 'h',
  createdAt: 1,
});

const comment = (id: string, authorId: string, createdAt: number): Comment => ({
  id,
  postId: 'p1',
  authorId,
  body: `text ${id}`,
  createdAt,
});

async function clearAll() {
  const stores: StoreName[] = ['users', 'comments'];
  for (const store of stores) {
    for (const row of await getAll(store)) {
      await del(store, row.id);
    }
  }
}

beforeEach(async () => {
  await clearAll();
  await put('users', user('post-author', 'Pat'));
  await put('users', user('commenter', 'Cam'));
  await put('users', user('stranger', 'Sam'));
});

afterEach(async () => {
  cleanup();
  await act(async () => {
    endSession();
  });
});

const renderThread = (expanded = false) =>
  render(
    <CommentThread
      postId="p1"
      postAuthorId="post-author"
      expanded={expanded}
    />,
  );

describe('CommentThread', () => {
  it('23 cannot send an empty reply', async () => {
    startSession('commenter');
    renderThread();
    const submit = screen.getByRole('button', { name: 'Submit' });
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Write a reply...'), {
      target: { value: '   ' },
    });
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    fireEvent.submit(submit.closest('form') as HTMLFormElement);
    await new Promise<void>(resolve => {
      setTimeout(resolve, 30);
    });
    expect(await getAllByIndex('comments', 'postId', 'p1')).toHaveLength(0);
  });

  it('24 a new comment shows with the commenter name, live, and clears the box', async () => {
    startSession('commenter');
    renderThread();
    const box = screen.getByLabelText('Write a reply...');
    fireEvent.change(box, { target: { value: 'Nice post' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByText('Nice post');
    expect(await screen.findByText('Cam Tester')).toBeTruthy();
    await waitFor(() => expect(box).toHaveProperty('value', ''));
    expect(await getAllByIndex('comments', 'postId', 'p1')).toHaveLength(1);
  });

  it('25 shows the oldest comment; the rest sit behind More comments, oldest first', async () => {
    await put('comments', comment('c3', 'commenter', 3));
    await put('comments', comment('c1', 'post-author', 1));
    await put('comments', comment('c2', 'stranger', 2));
    startSession('stranger');
    renderThread();
    await screen.findByText('text c1');
    expect(screen.queryByText('text c2')).toBeNull();
    expect(screen.queryByText('text c3')).toBeNull();
    const more = screen.getByRole('button', { name: 'More comments' });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(more);
    await screen.findByText('text c3');
    const items = screen.getAllByRole('listitem').map(li => li.textContent);
    expect(items[0]).toContain('text c1');
    expect(items[1]).toContain('text c2');
    expect(items[2]).toContain('text c3');
  });

  it('34 expanded shows every comment and no More comments button', async () => {
    await put('comments', comment('c1', 'post-author', 1));
    await put('comments', comment('c2', 'stranger', 2));
    startSession('stranger');
    renderThread(true);
    await screen.findByText('text c2');
    expect(screen.getByText('text c1')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'More comments' })).toBeNull();
  });

  it('26 delete shows for the comment author and the post author only, and removes that comment only', async () => {
    await put('comments', comment('c1', 'commenter', 1));
    await put('comments', comment('c2', 'stranger', 2));
    const rowsFor = async (viewer: string) => {
      cleanup();
      await act(async () => {
        startSession(viewer);
      });
      renderThread(true);
      await screen.findByText('text c2');
      return screen
        .getAllByRole('listitem')
        .map(li =>
          within(li).queryByRole('button', { name: 'Delete comment' }),
        );
    };
    expect((await rowsFor('commenter')).map(Boolean)).toEqual([true, false]);
    expect((await rowsFor('stranger')).map(Boolean)).toEqual([false, true]);
    expect((await rowsFor('post-author')).map(Boolean)).toEqual([true, true]);
    await act(async () => {
      endSession();
    });
    cleanup();
    renderThread(true);
    await screen.findByText('text c2');
    expect(screen.queryByRole('button', { name: 'Delete comment' })).toBeNull();

    cleanup();
    await act(async () => {
      startSession('post-author');
    });
    renderThread(true);
    await screen.findByText('text c1');
    const first = screen.getAllByRole('listitem')[0];
    fireEvent.click(
      within(first).getByRole('button', { name: 'Delete comment' }),
    );
    await waitFor(() => expect(screen.queryByText('text c1')).toBeNull());
    expect(screen.getByText('text c2')).toBeTruthy();
    const left = await getAllByIndex('comments', 'postId', 'p1');
    expect(left.map(c => c.id)).toEqual(['c2']);
  });

  it('shows Sign in required instead of the reply box when logged out', () => {
    renderThread();
    expect(screen.getByText('Sign in required')).toBeTruthy();
    expect(screen.queryByLabelText('Write a reply...')).toBeNull();
  });

  it('updates at once when another writer adds a comment', async () => {
    startSession('commenter');
    renderThread();
    await act(async () => {
      await tx(['comments'], 'readwrite', t =>
        put('comments', comment('c9', 'stranger', 9), t),
      );
    });
    await screen.findByText('text c9');
  });
});
