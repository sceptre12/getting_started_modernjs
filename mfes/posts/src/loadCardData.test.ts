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

  it('falls back to an empty author name when the user record is missing', async () => {
    const orphan: CardRepo = {
      ...repo('u1'),
      getUser: async () => undefined,
    };
    const d = await loadCardData(orphan, 'p1', 'u2');
    expect(d?.authorName).toBe('');
    expect(d?.rebloggerName).toBe('');
  });

  it("never marks a post as the visitor's own when both ids are absent", async () => {
    const noAuthor: CardRepo = {
      ...repo(null),
      getPost: async () => ({ ...post, authorId: null as unknown as string }),
    };
    expect((await loadCardData(noAuthor, 'p1'))?.isAuthor).toBe(false);
  });

  it('names the reblogger from the reblogger id, not the author', async () => {
    const d = await loadCardData(repo('u1'), 'p1', 'u2');
    expect(d?.authorName).toBe('Ada Lovelace');
    expect(d?.rebloggerName).toBe('Bo Peep');
  });
});
