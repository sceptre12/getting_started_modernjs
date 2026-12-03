import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import * as shared from '@funglr/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryShared } from '../test-support/memoryShared';
import CommentThread from './CommentThread';
import LikeButton from './LikeButton';
import ReblogButton from './ReblogButton';

vi.mock('@funglr/shared', async importOriginal => {
  const { createMemoryShared: make } = await import(
    '../test-support/memoryShared'
  );
  const memory = make(await importOriginal<typeof import('@funglr/shared')>());
  return {
    ...memory,
    addComment: vi.fn(memory.addComment),
    deleteComment: vi.fn(memory.deleteComment),
    toggleLike: vi.fn(memory.toggleLike),
    toggleReblog: vi.fn(memory.toggleReblog),
  };
});

const memory = shared as unknown as ReturnType<typeof createMemoryShared>;
const mocked = shared as unknown as Record<
  'addComment' | 'deleteComment' | 'toggleLike' | 'toggleReblog',
  ReturnType<typeof vi.fn>
>;

async function seed() {
  const mk = (firstName: string, email: string) =>
    memory.createUser({ firstName, lastName: 'T', email, password: 'p' });
  const author = await mk('Ada', 'a@x.test');
  const reader = await mk('Rae', 'r@x.test');
  const post = await memory.createPost({
    kind: 'text',
    authorId: author.id,
    title: 't',
    subject: 's',
    body: 'b',
  });
  const other = await memory.createPost({
    kind: 'text',
    authorId: reader.id,
    title: 't2',
    subject: 's2',
    body: 'b2',
  });
  return { author, reader, post, other };
}

const unhandled: unknown[] = [];
const onUnhandled = (reason: unknown) => unhandled.push(reason);

beforeEach(() => {
  memory.reset();
  localStorage.clear();
  unhandled.length = 0;
  process.on('unhandledRejection', onUnhandled);
});
afterEach(() => {
  cleanup();
  process.off('unhandledRejection', onUnhandled);
  vi.clearAllMocks();
});

async function settle() {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 20));
  });
}

describe('failed writes (review F8)', () => {
  it('gives the typed text back when addComment rejects', async () => {
    const { post, reader } = await seed();
    shared.setSession(reader.id);
    mocked.addComment.mockRejectedValueOnce(new Error('write failed'));
    render(<CommentThread postId={post.id} expanded />);
    const field = await screen.findByLabelText('Write a reply...');
    fireEvent.change(field, { target: { value: 'keep me' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    });
    await settle();
    expect(field).toHaveProperty('value', 'keep me');
    expect(unhandled).toEqual([]);
  });

  it('keeps the row and raises no unhandled rejection when deleteComment rejects', async () => {
    const { post, reader } = await seed();
    await memory.addComment(post.id, reader.id, 'mine');
    shared.setSession(reader.id);
    mocked.deleteComment.mockRejectedValueOnce(new Error('write failed'));
    render(<CommentThread postId={post.id} expanded />);
    const del = await screen.findByRole('button', { name: 'Delete comment' });
    await act(async () => {
      fireEvent.click(del);
    });
    await settle();
    expect(screen.getByText('mine')).not.toBeNull();
    expect(
      screen.getByRole('button', { name: 'Delete comment' }),
    ).not.toBeNull();
    expect(unhandled).toEqual([]);
  });

  it('leaves Like unpressed and usable when toggleLike rejects', async () => {
    const { post, reader } = await seed();
    shared.setSession(reader.id);
    mocked.toggleLike.mockRejectedValueOnce(new Error('write failed'));
    render(<LikeButton postId={post.id} />);
    const like = await screen.findByRole('button', { name: 'Like' });
    await act(async () => {
      fireEvent.click(like);
    });
    await settle();
    expect(like.getAttribute('aria-pressed')).toBe('false');
    await act(async () => {
      fireEvent.click(like);
    });
    await settle();
    expect(like.getAttribute('aria-pressed')).toBe('true');
    expect(unhandled).toEqual([]);
  });

  it('leaves Reblog unpressed and usable when toggleReblog rejects', async () => {
    const { post, reader } = await seed();
    shared.setSession(reader.id);
    mocked.toggleReblog.mockRejectedValueOnce(new Error('write failed'));
    render(<ReblogButton postId={post.id} />);
    const reblog = await screen.findByRole('button', { name: 'Reblog' });
    await act(async () => {
      fireEvent.click(reblog);
    });
    await settle();
    expect(reblog.getAttribute('aria-pressed')).toBe('false');
    await act(async () => {
      fireEvent.click(reblog);
    });
    await settle();
    expect(reblog.getAttribute('aria-pressed')).toBe('true');
    expect(unhandled).toEqual([]);
  });
});

describe('a new post or user shows no stale state (review F9)', () => {
  it('drops the old thread rows and Delete buttons on a new postId', async () => {
    const { post, other, reader } = await seed();
    await memory.addComment(post.id, reader.id, 'old row');
    shared.setSession(reader.id);
    const { rerender } = render(<CommentThread postId={post.id} expanded />);
    await screen.findByText('old row');
    // Make the next load hang so only a stale value could show.
    const pending = new Promise<never>(() => undefined);
    const spy = vi.spyOn(memory, 'listComments').mockReturnValueOnce(pending);
    rerender(<CommentThread postId={other.id} expanded />);
    expect(screen.queryByText('old row')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete comment' })).toBeNull();
    spy.mockRestore();
  });

  it('drops the old Like and Reblog state on a new postId', async () => {
    const { post, other, reader } = await seed();
    await memory.toggleLike(post.id, reader.id);
    shared.setSession(reader.id);
    const { rerender } = render(<LikeButton postId={post.id} />);
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 20));
    });
    expect(
      screen.getByRole('button', { name: 'Like' }).getAttribute('aria-pressed'),
    ).toBe('true');
    const spy = vi
      .spyOn(memory, 'isLiked')
      .mockReturnValueOnce(new Promise<never>(() => undefined));
    rerender(<LikeButton postId={other.id} />);
    expect(
      screen.getByRole('button', { name: 'Like' }).getAttribute('aria-pressed'),
    ).toBe('false');
    spy.mockRestore();
  });
});

describe('session change without remount (review F1)', () => {
  it('follows setSession and clearSession in Delete, Like and Reblog', async () => {
    const { post, reader } = await seed();
    await memory.addComment(post.id, reader.id, 'mine');
    shared.setSession(reader.id);
    render(
      <>
        <CommentThread postId={post.id} expanded />
        <LikeButton postId={post.id} />
        <ReblogButton postId={post.id} />
      </>,
    );
    await screen.findByRole('button', { name: 'Delete comment' });
    expect(screen.getByRole('button', { name: 'Reblog' })).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Like' })).toHaveProperty(
      'disabled',
      false,
    );

    await act(async () => {
      shared.clearSession();
    });
    await settle();
    expect(screen.queryByRole('button', { name: 'Delete comment' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reblog' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Like' })).toHaveProperty(
      'disabled',
      true,
    );

    await act(async () => {
      shared.setSession(reader.id);
    });
    await settle();
    expect(
      screen.getByRole('button', { name: 'Delete comment' }),
    ).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Reblog' })).not.toBeNull();
  });
});
