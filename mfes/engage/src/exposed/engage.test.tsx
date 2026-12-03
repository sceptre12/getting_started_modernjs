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
import NotesCount from './NotesCount';
import ReblogButton from './ReblogButton';

vi.mock('@funglr/shared', async importOriginal => {
  const { createMemoryShared: make } = await import(
    '../test-support/memoryShared'
  );
  return make(await importOriginal<typeof import('@funglr/shared')>());
});

const memory = shared as unknown as ReturnType<typeof createMemoryShared>;

async function seed() {
  const author = await memory.createUser({
    firstName: 'Ada',
    lastName: 'Author',
    email: 'a@x.test',
    password: 'p',
  });
  const reader = await memory.createUser({
    firstName: 'Rae',
    lastName: 'Reader',
    email: 'r@x.test',
    password: 'p',
  });
  const stranger = await memory.createUser({
    firstName: 'Sam',
    lastName: 'Stranger',
    email: 's@x.test',
    password: 'p',
  });
  const post = await memory.createPost({
    kind: 'text',
    authorId: author.id,
    title: 't',
    subject: 's',
    body: 'b',
  });
  return { author, reader, stranger, post };
}

beforeEach(() => {
  memory.reset();
  localStorage.clear();
});
afterEach(cleanup);

describe('23 reply field and Submit', () => {
  it('labels the field "Write a reply..." with a unique id per card', async () => {
    const { post } = await seed();
    render(
      <>
        <CommentThread postId={post.id} expanded />
        <CommentThread postId={post.id} expanded />
      </>,
    );
    const fields = await screen.findAllByLabelText('Write a reply...');
    expect(fields).toHaveLength(2);
    expect(fields[0].id).not.toBe('');
    expect(fields[0].id).not.toBe(fields[1].id);
  });

  it('does not send an empty reply', async () => {
    const { post, reader } = await seed();
    shared.setSession(reader.id);
    render(<CommentThread postId={post.id} expanded />);
    const field = await screen.findByLabelText('Write a reply...');
    fireEvent.change(field, { target: { value: '   ' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    });
    expect(await memory.listComments(post.id)).toHaveLength(0);
  });
});

describe('24 a new comment shows the commenter name', () => {
  it('shows the name at once without a reload', async () => {
    const { post, reader } = await seed();
    shared.setSession(reader.id);
    render(<CommentThread postId={post.id} expanded />);
    const field = await screen.findByLabelText('Write a reply...');
    fireEvent.change(field, { target: { value: 'hello there' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    });
    expect(await screen.findByText('Rae Reader')).not.toBeNull();
    expect(screen.getByText('hello there')).not.toBeNull();
    expect((field as HTMLInputElement).value).toBe('');
  });

  it('renders comment text as text, never as HTML', async () => {
    const { post, reader } = await seed();
    await memory.addComment(post.id, reader.id, '<b>bold</b>');
    const { container } = render(<CommentThread postId={post.id} expanded />);
    expect(await screen.findByText('<b>bold</b>')).not.toBeNull();
    expect(container.querySelector('b')).toBeNull();
  });
});

describe('25 oldest comment first, the rest behind More comments', () => {
  it('shows the oldest, then all oldest first', async () => {
    const { post, reader } = await seed();
    await memory.addComment(post.id, reader.id, 'first');
    await memory.addComment(post.id, reader.id, 'second');
    await memory.addComment(post.id, reader.id, 'third');
    render(<CommentThread postId={post.id} expanded={false} />);
    await screen.findByText('first');
    expect(screen.queryByText('second')).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'More comments' }));
    });
    const items = screen.getAllByRole('listitem').map(li => li.textContent);
    expect(items[0]).toContain('first');
    expect(items[1]).toContain('second');
    expect(items[2]).toContain('third');
    expect(screen.queryByRole('button', { name: 'More comments' })).toBeNull();
  });

  it('shows every comment oldest first and no More comments when expanded', async () => {
    const { post, reader } = await seed();
    await memory.addComment(post.id, reader.id, 'first');
    await memory.addComment(post.id, reader.id, 'second');
    await memory.addComment(post.id, reader.id, 'third');
    await memory.addComment(post.id, reader.id, 'fourth');
    render(<CommentThread postId={post.id} expanded={true} />);
    await screen.findByText('fourth');
    const items = screen.getAllByRole('listitem').map(li => li.textContent);
    expect(items).toHaveLength(4);
    expect(items[0]).toContain('first');
    expect(items[1]).toContain('second');
    expect(items[2]).toContain('third');
    expect(items[3]).toContain('fourth');
    expect(screen.queryByRole('button', { name: 'More comments' })).toBeNull();
  });

  it('offers no More comments for a single comment', async () => {
    const { post, reader } = await seed();
    await memory.addComment(post.id, reader.id, 'only');
    render(<CommentThread postId={post.id} expanded />);
    await screen.findByText('only');
    expect(screen.queryByRole('button', { name: 'More comments' })).toBeNull();
  });
});

describe('26 Delete comment', () => {
  it('is offered to the comment author', async () => {
    const { post, reader } = await seed();
    await memory.addComment(post.id, reader.id, 'mine');
    shared.setSession(reader.id);
    render(<CommentThread postId={post.id} expanded />);
    const button = await screen.findByRole('button', {
      name: 'Delete comment',
    });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(await memory.listComments(post.id)).toHaveLength(0);
    expect(screen.queryByText('mine')).toBeNull();
  });

  it('is offered to the post author', async () => {
    const { post, reader, author } = await seed();
    await memory.addComment(post.id, reader.id, 'theirs');
    shared.setSession(author.id);
    render(<CommentThread postId={post.id} expanded />);
    expect(
      await screen.findByRole('button', { name: 'Delete comment' }),
    ).not.toBeNull();
  });

  it('is not offered to a stranger or a logged-out visitor', async () => {
    const { post, reader, stranger } = await seed();
    await memory.addComment(post.id, reader.id, 'theirs');
    shared.setSession(stranger.id);
    render(<CommentThread postId={post.id} expanded />);
    await screen.findByText('theirs');
    expect(screen.queryByRole('button', { name: 'Delete comment' })).toBeNull();
    await act(async () => {
      shared.clearSession();
    });
    expect(screen.queryByRole('button', { name: 'Delete comment' })).toBeNull();
  });
});

describe('27 Like', () => {
  it('toggles aria-pressed and keeps the state for the user across a remount', async () => {
    const { post, reader } = await seed();
    shared.setSession(reader.id);
    const view = render(<LikeButton postId={post.id} />);
    const button = await screen.findByRole('button', { name: 'Like' });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    await act(async () => {
      fireEvent.click(button);
    });
    expect(
      (await screen.findByRole('button', { name: 'Like' })).getAttribute(
        'aria-pressed',
      ),
    ).toBe('true');
    view.unmount();
    render(<LikeButton postId={post.id} />);
    await act(() => Promise.resolve());
    expect(
      screen.getByRole('button', { name: 'Like' }).getAttribute('aria-pressed'),
    ).toBe('true');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Like' }));
    });
    expect(
      screen.getByRole('button', { name: 'Like' }).getAttribute('aria-pressed'),
    ).toBe('false');
  });
});

describe('28 Reblog', () => {
  it('is offered on another user post and toggles aria-pressed', async () => {
    const { post, reader } = await seed();
    shared.setSession(reader.id);
    render(<ReblogButton postId={post.id} />);
    const button = await screen.findByRole('button', { name: 'Reblog' });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    await act(async () => {
      fireEvent.click(button);
    });
    expect(
      screen
        .getByRole('button', { name: 'Reblog' })
        .getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('is not offered on the user own post', async () => {
    const { post, author } = await seed();
    shared.setSession(author.id);
    render(<ReblogButton postId={post.id} />);
    await act(() => Promise.resolve());
    expect(screen.queryByRole('button', { name: 'Reblog' })).toBeNull();
  });
});

describe('29 NotesCount', () => {
  it('shows N notes = likes + reblogs and updates at once', async () => {
    const { post, reader, stranger } = await seed();
    shared.setSession(reader.id);
    render(
      <>
        <NotesCount postId={post.id} />
        <LikeButton postId={post.id} />
        <ReblogButton postId={post.id} />
      </>,
    );
    expect(await screen.findByText('0 notes')).not.toBeNull();
    await act(async () => {
      fireEvent.click(await screen.findByRole('button', { name: 'Like' }));
    });
    expect(await screen.findByText('1 notes')).not.toBeNull();
    await act(async () => {
      fireEvent.click(await screen.findByRole('button', { name: 'Reblog' }));
    });
    expect(await screen.findByText('2 notes')).not.toBeNull();
    await act(async () => {
      await memory.toggleLike(post.id, stranger.id);
    });
    expect(await screen.findByText('3 notes')).not.toBeNull();
  });
});
