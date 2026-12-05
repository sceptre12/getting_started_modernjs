import { act, render, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  DATA_CHANGED_EVENT,
  addComment,
  clearSession,
  listComments,
} from '@funglr/shared';
import type { DataChangedDetail } from '@funglr/shared';

import Comments from './Comments';
import { addInOrder, makeTextPost, makeUser, signIn } from './testData';

function recordCommentEvents(): {
  ops: () => string[];
  stop: () => void;
} {
  const seen: string[] = [];
  const handler = (event: Event) => {
    const { detail } = event as CustomEvent<DataChangedDetail>;
    if (detail.store === 'comments') {
      seen.push(detail.op);
    }
  };
  window.addEventListener(DATA_CHANGED_EVENT, handler);
  return {
    ops: () => seen,
    stop: () => window.removeEventListener(DATA_CHANGED_EVENT, handler),
  };
}

describe('Comments', () => {
  it('sends a reply and shows it with the commenter name at once', async () => {
    const author = await makeUser('Ada');
    const viewer = await makeUser('Bob');
    const post = await makeTextPost(author);
    signIn(viewer);
    render(<Comments postId={post.id} />);

    const box = await screen.findByLabelText('Write a reply...');
    await userEvent.type(box, 'Nice post');
    const form = screen.getByRole('form', { name: 'Reply' });
    await userEvent.click(within(form).getByRole('button', { name: 'Submit' }));

    const item = await screen.findByRole('listitem', { name: 'Bob Tester' });
    expect(within(item).getByText('Nice post')).toBeTruthy();
    await waitFor(() => expect((box as HTMLInputElement).value).toBe(''));
    expect(await listComments(post.id)).toHaveLength(1);
  });

  it('blocks an empty or blank reply', async () => {
    const author = await makeUser('Ada');
    const post = await makeTextPost(author);
    signIn(author);
    render(<Comments postId={post.id} />);

    const box = await screen.findByLabelText('Write a reply...');
    const submit = screen.getByRole('button', { name: 'Submit' });
    await userEvent.click(submit);
    await userEvent.type(box, '   ');
    await userEvent.click(submit);

    expect(screen.queryByRole('listitem')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(await listComments(post.id)).toHaveLength(0);
  });

  it('shows no reply box without a session', async () => {
    const author = await makeUser('Ada');
    const post = await makeTextPost(author);
    await addComment(post.id, author.id, 'First');
    clearSession();
    render(<Comments postId={post.id} />);

    expect(
      await screen.findByRole('listitem', { name: 'Ada Tester' }),
    ).toBeTruthy();
    expect(screen.queryByLabelText('Write a reply...')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete comment' })).toBeNull();
  });

  it('shows the oldest comment and keeps the rest behind More comments, oldest first', async () => {
    const author = await makeUser('Ada');
    const bob = await makeUser('Bob');
    const cy = await makeUser('Cy');
    const post = await makeTextPost(author);
    await addInOrder(post, [
      [bob, 'one'],
      [cy, 'two'],
      [author, 'three'],
    ]);
    signIn(author);
    render(<Comments postId={post.id} />);

    const first = await screen.findByRole('listitem', { name: 'Bob Tester' });
    expect(within(first).getByText('one')).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    const more = screen.getByRole('button', { name: 'More comments' });
    expect(more.getAttribute('aria-expanded')).toBe('false');

    await userEvent.click(more);

    const items = screen.getAllByRole('listitem');
    expect(items.map(item => item.getAttribute('aria-label'))).toEqual([
      'Bob Tester',
      'Cy Tester',
      'Ada Tester',
    ]);
    expect(more.getAttribute('aria-expanded')).toBe('true');
  });

  it('has no More comments button for a single comment', async () => {
    const author = await makeUser('Ada');
    const post = await makeTextPost(author);
    await addComment(post.id, author.id, 'only');
    signIn(author);
    render(<Comments postId={post.id} />);
    await screen.findByRole('listitem', { name: 'Ada Tester' });
    expect(screen.queryByRole('button', { name: 'More comments' })).toBeNull();
  });

  it('opens every comment when expanded is set', async () => {
    const author = await makeUser('Ada');
    const bob = await makeUser('Bob');
    const post = await makeTextPost(author);
    await addInOrder(post, [
      [bob, 'one'],
      [author, 'two'],
    ]);
    signIn(author);
    render(<Comments postId={post.id} expanded />);

    await waitFor(() =>
      expect(screen.getAllByRole('listitem')).toHaveLength(2),
    );
    expect(
      screen
        .getByRole('button', { name: 'More comments' })
        .getAttribute('aria-expanded'),
    ).toBe('true');
  });

  it('breaks createdAt ties by id ascending', async () => {
    const author = await makeUser('Ada');
    const post = await makeTextPost(author);
    const first = await addComment(post.id, author.id, 'a');
    const second = await addComment(post.id, author.id, 'b');
    const rows = await listComments(post.id);
    const expected = [first, second]
      .sort((x, y) => x.createdAt - y.createdAt || (x.id < y.id ? -1 : 1))
      .map(row => row.body);
    signIn(author);
    render(<Comments postId={post.id} expanded />);
    await waitFor(() =>
      expect(screen.getAllByRole('listitem')).toHaveLength(2),
    );
    const bodies = screen
      .getAllByRole('listitem')
      .map(item => item.querySelectorAll('p')[1]?.textContent);
    expect(bodies).toEqual(expected);
    expect(rows.map(row => row.body)).toEqual(expected);
  });

  it('offers Delete comment only to the comment author and the post author', async () => {
    const postAuthor = await makeUser('Ada');
    const bob = await makeUser('Bob');
    const cy = await makeUser('Cy');
    const post = await makeTextPost(postAuthor);
    await addInOrder(post, [
      [bob, 'from bob'],
      [cy, 'from cy'],
    ]);

    // A stranger sees no Delete comment button.
    const dan = await makeUser('Dan');
    signIn(dan);
    const stranger = render(<Comments postId={post.id} expanded />);
    await waitFor(() =>
      expect(screen.getAllByRole('listitem')).toHaveLength(2),
    );
    expect(screen.queryByRole('button', { name: 'Delete comment' })).toBeNull();
    stranger.unmount();

    // A commenter sees it on their own comment only.
    signIn(cy);
    const commenter = render(<Comments postId={post.id} expanded />);
    const cyItem = await screen.findByRole('listitem', { name: 'Cy Tester' });
    const bobItem = screen.getByRole('listitem', { name: 'Bob Tester' });
    expect(
      within(cyItem).getByRole('button', { name: 'Delete comment' }),
    ).toBeTruthy();
    expect(
      within(bobItem).queryByRole('button', { name: 'Delete comment' }),
    ).toBeNull();
    commenter.unmount();

    // The post author sees it on every comment.
    signIn(postAuthor);
    render(<Comments postId={post.id} expanded />);
    await waitFor(() =>
      expect(screen.getAllByRole('listitem')).toHaveLength(2),
    );
    expect(
      screen.getAllByRole('button', { name: 'Delete comment' }),
    ).toHaveLength(2);
  });

  it('deletes only the chosen comment', async () => {
    const postAuthor = await makeUser('Ada');
    const bob = await makeUser('Bob');
    const post = await makeTextPost(postAuthor);
    await addInOrder(post, [
      [bob, 'from bob'],
      [postAuthor, 'from ada'],
    ]);
    signIn(postAuthor);
    render(<Comments postId={post.id} expanded />);

    const bobItem = await screen.findByRole('listitem', { name: 'Bob Tester' });
    await userEvent.click(
      within(bobItem).getByRole('button', { name: 'Delete comment' }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('listitem', { name: 'Bob Tester' })).toBeNull(),
    );
    expect(screen.getByRole('listitem', { name: 'Ada Tester' })).toBeTruthy();
    const left = await listComments(post.id);
    expect(left.map(row => row.body)).toEqual(['from ada']);
  });

  it('updates a second mounted instance with no reload', async () => {
    const author = await makeUser('Ada');
    const bob = await makeUser('Bob');
    const post = await makeTextPost(author);
    signIn(bob);
    render(
      <>
        <div data-testid="one">
          <Comments postId={post.id} />
        </div>
        <div data-testid="two">
          <Comments postId={post.id} />
        </div>
      </>,
    );
    const one = within(screen.getByTestId('one'));
    const two = within(screen.getByTestId('two'));

    await userEvent.type(
      await one.findByLabelText('Write a reply...'),
      'hi there',
    );
    await userEvent.click(one.getByRole('button', { name: 'Submit' }));

    expect(
      await two.findByRole('listitem', { name: 'Bob Tester' }),
    ).toBeTruthy();
    expect(two.getByText('hi there')).toBeTruthy();

    const item = two.getByRole('listitem', { name: 'Bob Tester' });
    await userEvent.click(
      within(item).getByRole('button', { name: 'Delete comment' }),
    );
    await waitFor(() => expect(one.queryByRole('listitem')).toBeNull());
    await waitFor(() => expect(two.queryByRole('listitem')).toBeNull());
  });

  it('emits funglr:data-changed with op put then op delete for comments', async () => {
    const author = await makeUser('Ada');
    const post = await makeTextPost(author);
    signIn(author);
    render(<Comments postId={post.id} />);
    const recorder = recordCommentEvents();

    await userEvent.type(
      await screen.findByLabelText('Write a reply...'),
      'ping',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    const item = await screen.findByRole('listitem', { name: 'Ada Tester' });
    await userEvent.click(
      within(item).getByRole('button', { name: 'Delete comment' }),
    );
    await waitFor(() => expect(screen.queryByRole('listitem')).toBeNull());
    recorder.stop();

    expect(recorder.ops()).toEqual(['put', 'delete']);
  });

  it('shows a comment written elsewhere at once', async () => {
    const author = await makeUser('Ada');
    const post = await makeTextPost(author);
    signIn(author);
    render(<Comments postId={post.id} />);
    await screen.findByLabelText('Write a reply...');
    await act(async () => {
      await addComment(post.id, author.id, 'from elsewhere');
    });
    expect(await screen.findByText('from elsewhere')).toBeTruthy();
  });
});
