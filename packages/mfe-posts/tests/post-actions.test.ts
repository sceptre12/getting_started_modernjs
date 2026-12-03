import { describe, expect, it } from 'vitest';
import {
  countByIndex,
  get,
  likeId,
  put,
  reblogId,
  type Post,
} from '@funglr/contract';
import {
  deletePost,
  notesText,
  toggleLike,
  toggleReblog,
} from '../src/lib/post-actions';

function post(id: string, authorId: string, fileId?: string): Post {
  return {
    id,
    authorId,
    kind: fileId ? 'image' : 'text',
    title: `Title ${id}`,
    subject: 'S',
    body: 'B',
    fileId,
    createdAt: 1,
  };
}

async function fixture(id: string) {
  const author = `author-${id}`;
  await put('posts', post(id, author, `file-${id}`));
  await put('files', {
    id: `file-${id}`,
    postId: id,
    name: 'a.png',
    mime: 'image/png',
    size: 3,
    data: new ArrayBuffer(3),
  });
  await put('comments', {
    id: `c1-${id}`,
    postId: id,
    authorId: author,
    body: 'one',
    createdAt: 1,
  });
  await put('comments', {
    id: `c2-${id}`,
    postId: id,
    authorId: 'x',
    body: 'two',
    createdAt: 2,
  });
  await put('likes', {
    id: likeId(id, 'u1'),
    postId: id,
    userId: 'u1',
    createdAt: 1,
  });
  await put('reblogs', {
    id: reblogId(id, 'u2'),
    postId: id,
    userId: 'u2',
    createdAt: 1,
  });
  return author;
}

describe('22 delete post', () => {
  it('cascades to file, comments, likes and reblogs and leaves other posts alone', async () => {
    const author = await fixture('del-a');
    await fixture('del-keep');
    expect(await deletePost('del-a', author)).toBe(true);
    expect(await get('posts', 'del-a')).toBeUndefined();
    expect(await get('files', 'file-del-a')).toBeUndefined();
    expect(await countByIndex('comments', 'postId', 'del-a')).toBe(0);
    expect(await countByIndex('likes', 'postId', 'del-a')).toBe(0);
    expect(await countByIndex('reblogs', 'postId', 'del-a')).toBe(0);
    expect(await get('posts', 'del-keep')).toBeDefined();
    expect(await countByIndex('comments', 'postId', 'del-keep')).toBe(2);
    expect(await get('files', 'file-del-keep')).toBeDefined();
  });

  it('is refused for anyone but the author and writes nothing', async () => {
    await fixture('del-b');
    expect(await deletePost('del-b', 'someone-else')).toBe(false);
    expect(await get('posts', 'del-b')).toBeDefined();
    expect(await countByIndex('comments', 'postId', 'del-b')).toBe(2);
  });

  it('runs in one transaction that emits one change event for all five stores', async () => {
    const author = await fixture('del-c');
    const events: string[][] = [];
    const listener = (e: Event) =>
      events.push((e as CustomEvent<{ stores: string[] }>).detail.stores);
    window.addEventListener('funglr:change', listener);
    await deletePost('del-c', author);
    window.removeEventListener('funglr:change', listener);
    expect(events).toHaveLength(1);
    expect([...events[0]].sort()).toEqual(
      ['comments', 'files', 'likes', 'posts', 'reblogs'].sort(),
    );
  });
});

describe('27 like toggle', () => {
  it('toggles on and off and is idempotent per user', async () => {
    expect(await toggleLike('like-p', 'u1')).toBe(true);
    expect(await countByIndex('likes', 'postId', 'like-p')).toBe(1);
    expect(await toggleLike('like-p', 'u2')).toBe(true);
    expect(await countByIndex('likes', 'postId', 'like-p')).toBe(2);
    expect(await toggleLike('like-p', 'u1')).toBe(false);
    expect(await countByIndex('likes', 'postId', 'like-p')).toBe(1);
  });
});

describe('28 reblog toggle', () => {
  it('toggles on other users posts', async () => {
    await put('posts', post('rb-p', 'rb-author'));
    expect(await toggleReblog('rb-p', 'rb-user')).toBe(true);
    expect(await countByIndex('reblogs', 'postId', 'rb-p')).toBe(1);
    expect(await toggleReblog('rb-p', 'rb-user')).toBe(false);
    expect(await countByIndex('reblogs', 'postId', 'rb-p')).toBe(0);
  });

  it('refuses own posts and missing posts and writes nothing', async () => {
    await put('posts', post('rb-own', 'rb-author'));
    expect(await toggleReblog('rb-own', 'rb-author')).toBeNull();
    expect(await toggleReblog('rb-missing', 'rb-user')).toBeNull();
    expect(await countByIndex('reblogs', 'postId', 'rb-own')).toBe(0);
    expect(await countByIndex('reblogs', 'postId', 'rb-missing')).toBe(0);
  });
});

describe('29 notes', () => {
  it('is likes + reblogs, always "notes"', () => {
    expect(notesText(0, 0)).toBe('0 notes');
    expect(notesText(1, 0)).toBe('1 notes');
    expect(notesText(2, 3)).toBe('5 notes');
  });
});
