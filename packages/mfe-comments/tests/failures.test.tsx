import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';

const fail = vi.hoisted(() => ({ put: false, del: false }));

vi.mock('@funglr/contract', async importOriginal => {
  const actual = await importOriginal<typeof import('@funglr/contract')>();
  return {
    ...actual,
    put: (...args: Parameters<typeof actual.put>) =>
      fail.put
        ? Promise.reject(new Error('write failed'))
        : actual.put(...args),
    del: (...args: Parameters<typeof actual.del>) =>
      fail.del
        ? Promise.reject(new Error('delete failed'))
        : actual.del(...args),
  };
});

const contract = await import('@funglr/contract');
const { default: CommentThread } = await import('../src/exposed/CommentThread');

beforeEach(async () => {
  fail.put = false;
  fail.del = false;
  for (const row of await contract.getAll('comments')) {
    await contract.del('comments', row.id);
  }
  await contract.put('users', {
    id: 'u1',
    firstName: 'Una',
    lastName: 'One',
    email: 'u1@t.t',
    salt: 's',
    passwordHash: 'h',
    createdAt: 1,
  });
  contract.startSession('u1');
});

afterEach(() => {
  cleanup();
  contract.endSession();
});

describe('failure paths', () => {
  it('a failed reply write keeps the text and shows an error', async () => {
    render(<CommentThread postId="p1" postAuthorId="u1" />);
    const box = screen.getByLabelText('Write a reply...');
    fireEvent.change(box, { target: { value: 'keep me' } });
    fail.put = true;
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByRole('alert');
    expect(screen.getByRole('alert').textContent).toContain('reply');
    expect(box).toHaveProperty('value', 'keep me');
    expect(
      await contract.getAllByIndex('comments', 'postId', 'p1'),
    ).toHaveLength(0);
  });

  it('a failed delete shows an error and keeps the comment', async () => {
    await contract.put('comments', {
      id: 'c1',
      postId: 'p1',
      authorId: 'u1',
      body: 'stay',
      createdAt: 1,
    });
    render(<CommentThread postId="p1" postAuthorId="u1" />);
    await screen.findByText('stay');
    fail.del = true;
    fireEvent.click(screen.getByRole('button', { name: 'Delete comment' }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('delete'),
    );
    expect(screen.getByText('stay')).toBeTruthy();
  });
});
