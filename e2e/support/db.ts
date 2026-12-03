import type { Page } from '@playwright/test';

/**
 * Read-only: every record of one IndexedDB store of the `funglr` database.
 * Used only to see what was saved or removed, never to change anything.
 */
export async function readStore(
  page: Page,
  store:
    | 'users'
    | 'posts'
    | 'files'
    | 'comments'
    | 'likes'
    | 'reblogs'
    | 'follows',
): Promise<Record<string, unknown>[]> {
  return page.evaluate(
    name =>
      new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const open = indexedDB.open('funglr');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const req = db
            .transaction(name, 'readonly')
            .objectStore(name)
            .getAll();
          req.onerror = () => reject(req.error);
          req.onsuccess = () => {
            db.close();
            resolve(req.result);
          };
        };
      }),
    store,
  );
}

/**
 * Read-only: how many records of the post (itself, its likes, reblogs and
 * comments) are still stored. All zero once the post is deleted (22).
 */
export async function recordsOfPost(
  page: Page,
  postId: string,
): Promise<Record<'posts' | 'likes' | 'reblogs' | 'comments', number>> {
  const count = async (
    store: 'posts' | 'likes' | 'reblogs' | 'comments',
  ): Promise<number> =>
    (await readStore(page, store)).filter(
      r => r.id === postId || r.postId === postId,
    ).length;
  return {
    posts: await count('posts'),
    likes: await count('likes'),
    reblogs: await count('reblogs'),
    comments: await count('comments'),
  };
}
