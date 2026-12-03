import { describe, expect, it } from 'vitest';
import { loadCardData } from './loadCardData';
import type { CardPost, CardRepo } from './loadCardData';

const post: CardPost = {
  id: 'p1',
  kind: 'text',
  authorId: 'u1',
  title: 'T',
  subject: 'S',
  body: '<b>B</b>',
};
const users: Record<string, { firstName: string; lastName: string }> = {
  u1: { firstName: 'Ada', lastName: 'Lovelace' },
  u2: { firstName: 'Bo', lastName: 'Peep' },
};
const repo = (session: string | null): CardRepo => ({
  getPost: async id => (id === 'p1' ? post : undefined),
  getUser: async id => users[id],
  getSessionUserId: () => session,
});

describe('loadCardData', () => {
  it('returns null for a missing post', async () => {
    expect(await loadCardData(repo('u1'), 'nope')).toBeNull();
  });

  it('names the author and marks the author as owner', async () => {
    const d = await loadCardData(repo('u1'), 'p1');
    expect(d?.authorName).toBe('Ada Lovelace');
    expect(d?.isAuthor).toBe(true);
    expect(d?.rebloggerName).toBeUndefined();
  });

  it('hides delete for another user and for a logged-out visitor', async () => {
    expect((await loadCardData(repo('u2'), 'p1'))?.isAuthor).toBe(false);
    expect((await loadCardData(repo(null), 'p1'))?.isAuthor).toBe(false);
  });

  it('resolves the reblogger name', async () => {
    const d = await loadCardData(repo('u2'), 'p1', 'u2');
    expect(d?.rebloggerName).toBe('Bo Peep');
  });
});
