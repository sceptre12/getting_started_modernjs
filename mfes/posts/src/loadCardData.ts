export type CardPost = {
  id: string;
  kind: 'text' | 'image' | 'audio';
  authorId: string;
  title: string;
  subject: string;
  body: string;
  file?: { name: string; mime: string; size: number; blob: Blob };
};
type CardUser = { firstName: string; lastName: string };

export type CardRepo = {
  getPost: (id: string) => Promise<CardPost | undefined | null>;
  getUser: (id: string) => Promise<CardUser | undefined | null>;
  getSessionUserId: () => string | null | Promise<string | null>;
};

export type CardData = {
  post: CardPost;
  authorName: string;
  rebloggerName?: string;
  isAuthor: boolean;
};

const fullName = (u: CardUser | undefined | null): string =>
  u ? `${u.firstName} ${u.lastName}` : '';

/** Reads everything one card shows; null when the post does not exist (any more). */
export async function loadCardData(
  repo: CardRepo,
  postId: string,
  rebloggedBy?: string,
): Promise<CardData | null> {
  const post = await repo.getPost(postId);
  if (!post) {
    return null;
  }
  const [author, reblogger, sessionUserId] = await Promise.all([
    repo.getUser(post.authorId),
    rebloggedBy ? repo.getUser(rebloggedBy) : Promise.resolve(undefined),
    repo.getSessionUserId(),
  ]);
  return {
    post,
    authorName: fullName(author),
    rebloggerName: rebloggedBy ? fullName(reblogger) : undefined,
    isAuthor: sessionUserId !== null && sessionUserId === post.authorId,
  };
}
