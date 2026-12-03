import type * as Shared from '@funglr/shared';

type SharedModule = typeof Shared;

/**
 * `@funglr/shared` with its repositories held in memory (no IndexedDB in jsdom);
 * events, session and `useStore` stay the real ones. Tests only.
 */
export function createMemoryShared(actual: SharedModule) {
  const users = new Map<string, Shared.User>();
  const posts = new Map<string, Shared.Post>();
  const comments = new Map<string, Shared.Comment>();
  const likes = new Set<string>();
  const reblogs = new Set<string>();
  let clock = 1;

  const fake = {
    reset() {
      users.clear();
      posts.clear();
      comments.clear();
      likes.clear();
      reblogs.clear();
    },
    async createUser(input: Shared.CreateUserInput) {
      const user: Shared.User = {
        id: `u${users.size + 1}`,
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        passwordHash: '',
        createdAt: clock++,
      };
      users.set(user.id, user);
      actual.emitChange({ store: 'users', op: 'put', id: user.id });
      return user;
    },
    async getUser(id: string) {
      return users.get(id);
    },
    async listUsers() {
      return [...users.values()];
    },
    async createPost(input: Shared.CreatePostInput) {
      const post: Shared.Post = {
        ...input,
        id: `p${posts.size + 1}`,
        createdAt: clock++,
      };
      posts.set(post.id, post);
      actual.emitChange({ store: 'posts', op: 'put', id: post.id });
      return post;
    },
    async getPost(id: string) {
      return posts.get(id);
    },
    async listPostsByAuthor(userId: string) {
      return [...posts.values()].filter(post => post.authorId === userId);
    },
    async addComment(postId: string, authorId: string, body: string) {
      const comment: Shared.Comment = {
        id: `c${comments.size + 1}-${clock}`,
        postId,
        authorId,
        body,
        createdAt: clock++,
      };
      comments.set(comment.id, comment);
      actual.emitChange({ store: 'comments', op: 'put', id: comment.id });
      return comment;
    },
    async listComments(postId: string) {
      return [...comments.values()]
        .filter(comment => comment.postId === postId)
        .sort((a, b) => a.createdAt - b.createdAt);
    },
    async deleteComment(id: string) {
      comments.delete(id);
      actual.emitChange({ store: 'comments', op: 'delete', id });
    },
    async toggleLike(postId: string, userId: string) {
      return flip(likes, 'likes', postId, userId);
    },
    async toggleReblog(postId: string, userId: string) {
      return flip(reblogs, 'reblogs', postId, userId);
    },
    async isLiked(postId: string, userId: string) {
      return likes.has(`${postId}:${userId}`);
    },
    async isReblogged(postId: string, userId: string) {
      return reblogs.has(`${postId}:${userId}`);
    },
    async notesCount(postId: string) {
      const prefix = `${postId}:`;
      const count = (set: Set<string>) =>
        [...set].filter(id => id.startsWith(prefix)).length;
      return count(likes) + count(reblogs);
    },
  };

  function flip(
    set: Set<string>,
    store: 'likes' | 'reblogs',
    postId: string,
    userId: string,
  ): boolean {
    const id = `${postId}:${userId}`;
    const on = !set.has(id);
    if (on) {
      set.add(id);
    } else {
      set.delete(id);
    }
    actual.emitChange({ store, op: on ? 'put' : 'delete', id });
    return on;
  }

  return { ...actual, ...fake };
}
