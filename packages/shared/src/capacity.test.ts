import { describe, expect, it } from 'vitest';
import { createPost, listPosts } from './index';
import { makeFile, makeUser } from './test-helpers';

// fake-indexeddb may not keep a jsdom Blob byte for byte (untested here); the
// check is that 20 posts with a 1 MB file each store and read back in full.
describe('capacity (ST-3)', () => {
  it('stores 20 posts that each carry a 1 MB file and reads them all back', async () => {
    const author = await makeUser();
    const size = 1048576;
    for (let i = 0; i < 20; i += 1) {
      await createPost({
        authorId: author.id,
        kind: 'image',
        title: `post ${i}`,
        subject: 's',
        file: makeFile(`img${i}.png`, size, 'image/png'),
      });
    }
    const posts = await listPosts();
    expect(posts.length).toBe(20);
    posts.forEach(post => {
      expect(post.file && post.file.size).toBe(size);
      expect(post.file && post.file.mimeType).toBe('image/png');
      expect(post.file && post.file.data).toBeDefined();
    });
  }, 60000);
});
