import { createPost, listPosts } from '@funglr/shared';
import type { Post } from '@funglr/shared';

export const DEMO_POST_TITLE = 'Demo post';

export async function findDemoPost(): Promise<Post | null> {
  const posts = await listPosts();
  return posts.find(post => post.title === DEMO_POST_TITLE) ?? null;
}

let pending: Promise<unknown> | null = null;

// Standalone only (MF-5): makes sure the one demo post exists. Concurrent
// calls share one run, so a remount cannot create two posts.
export function ensureDemoPost(authorId: string): Promise<unknown> {
  if (!pending) {
    pending = (async () => {
      if (!(await findDemoPost())) {
        await createPost({
          authorId,
          kind: 'text',
          title: DEMO_POST_TITLE,
          subject: 'Standalone demo',
          body: 'A post to try the comment section on',
        });
      }
    })().finally(() => {
      pending = null;
    });
  }
  return pending;
}
