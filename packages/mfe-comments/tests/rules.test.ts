import { describe, expect, it } from 'vitest';
import type { Comment } from '@funglr/contract';
import {
  canDeleteComment,
  commenterName,
  isReplyValid,
  sortOldestFirst,
  viewThread,
} from '../src/rules';

const comment = (id: string, createdAt: number, authorId = 'u1'): Comment => ({
  id,
  postId: 'p1',
  authorId,
  body: `body ${id}`,
  createdAt,
});

describe('23 reply validity', () => {
  it('refuses empty and blank replies', () => {
    expect(isReplyValid('')).toBe(false);
    expect(isReplyValid('   \n\t')).toBe(false);
  });
  it('accepts text', () => {
    expect(isReplyValid('hi')).toBe(true);
    expect(isReplyValid('  hi  ')).toBe(true);
  });
});

describe('24 commenter name', () => {
  it('is first and last name', () => {
    expect(commenterName({ firstName: 'Ada', lastName: 'Lovelace' })).toBe(
      'Ada Lovelace',
    );
  });
  it('falls back when the user is gone', () => {
    expect(commenterName(undefined)).toBe('Unknown user');
  });
});

describe('25 thread view', () => {
  const list = [comment('c', 3), comment('a', 1), comment('b', 2)];

  it('sorts oldest first, ties by id', () => {
    expect(sortOldestFirst(list).map(c => c.id)).toEqual(['a', 'b', 'c']);
    expect(
      sortOldestFirst([comment('y', 1), comment('x', 1)]).map(c => c.id),
    ).toEqual(['x', 'y']);
  });

  it('shows only the oldest comment while closed', () => {
    const view = viewThread(list, false, false);
    expect(view.first?.id).toBe('a');
    expect(view.visibleRest).toEqual([]);
    expect(view.showMoreButton).toBe(true);
  });

  it('opens the rest oldest first', () => {
    const view = viewThread(list, true, false);
    expect(view.visibleRest.map(c => c.id)).toEqual(['b', 'c']);
  });

  it('has no More comments button for 0 or 1 comment', () => {
    expect(viewThread([], false, false).showMoreButton).toBe(false);
    expect(viewThread([comment('a', 1)], false, false).showMoreButton).toBe(
      false,
    );
  });

  it('34 expanded shows everything and no button', () => {
    const view = viewThread(list, false, true);
    expect(view.visibleRest.map(c => c.id)).toEqual(['b', 'c']);
    expect(view.showMoreButton).toBe(false);
  });
});

describe('26 delete rights', () => {
  const c = comment('c1', 1, 'commenter');
  it('allows the comment author', () => {
    expect(canDeleteComment(c, 'commenter', 'postAuthor')).toBe(true);
  });
  it('allows the post author', () => {
    expect(canDeleteComment(c, 'postAuthor', 'postAuthor')).toBe(true);
  });
  it('refuses everyone else and logged-out viewers', () => {
    expect(canDeleteComment(c, 'stranger', 'postAuthor')).toBe(false);
    expect(canDeleteComment(c, undefined, 'postAuthor')).toBe(false);
  });
});
