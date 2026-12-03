import { describe, expect, it } from 'vitest';
import { buildTimeline, type Post, type Reblog, type User } from '../src';

const user = (id: string, firstName: string): User => ({
  id,
  firstName,
  lastName: 'Test',
  email: `${id}@test.funglr`,
  salt: 's',
  passwordHash: 'h',
  createdAt: 0,
});
const post = (id: string, authorId: string, createdAt: number): Post => ({
  id,
  authorId,
  kind: 'text',
  title: id,
  subject: 's',
  body: 'b',
  createdAt,
});
const reblog = (postId: string, userId: string, createdAt: number): Reblog => ({
  id: `${postId}:${userId}`,
  postId,
  userId,
  createdAt,
});

describe('buildTimeline', () => {
  it('orders posts by post time and reblogs by reblog time, newest first', () => {
    const ann = user('ann', 'Ann');
    const bob = user('bob', 'Bob');
    const items = buildTimeline({
      posts: [
        post('old', 'ann', 1),
        post('mid', 'bob', 5),
        post('new', 'ann', 9),
      ],
      reblogs: [reblog('old', 'bob', 7)],
      users: [ann, bob],
    });
    expect(
      items.map(
        i =>
          `${i.post.id}${i.rebloggedBy ? `<${i.rebloggedBy.id}` : ''}@${i.at}`,
      ),
    ).toEqual(['new@9', 'old<bob@7', 'mid@5', 'old@1']);
    const rebloggedItem = items[1];
    expect(rebloggedItem.post.authorId).toBe('ann');
    expect(rebloggedItem.rebloggedBy?.firstName).toBe('Bob');
  });

  it('leaves out reblogs whose post or reblogger is missing', () => {
    const items = buildTimeline({
      posts: [post('p1', 'ann', 1)],
      reblogs: [reblog('gone', 'bob', 2), reblog('p1', 'nobody', 3)],
      users: [user('ann', 'Ann'), user('bob', 'Bob')],
    });
    expect(items.map(i => i.post.id)).toEqual(['p1']);
    expect(buildTimeline({ posts: [], reblogs: [], users: [] })).toEqual([]);
  });
});
