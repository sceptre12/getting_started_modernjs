import {
  getNotes,
  getPost,
  getUser,
  listLikes,
  listReblogs,
} from '@funglr/shared';
import type { Post, User } from '@funglr/shared';

export interface CardData {
  post: Post | undefined;
  author: User | undefined;
  reblogger: User | undefined;
  notes: number;
  likedByViewer: boolean;
  rebloggedByViewer: boolean;
}

// One read of everything a card shows; used with useLiveQuery over
// posts, users, likes and reblogs so every change shows at once (EV-4).
export async function loadCardData(
  postId: string,
  viewerId: string | null,
  rebloggerId: string | undefined,
): Promise<CardData> {
  const post = await getPost(postId);
  if (!post) {
    return {
      post: undefined,
      author: undefined,
      reblogger: undefined,
      notes: 0,
      likedByViewer: false,
      rebloggedByViewer: false,
    };
  }
  const [author, reblogger, notes, likes, reblogs] = await Promise.all([
    getUser(post.authorId),
    rebloggerId ? getUser(rebloggerId) : Promise.resolve(undefined),
    getNotes(postId),
    listLikes(postId),
    listReblogs(postId),
  ]);
  return {
    post,
    author,
    reblogger,
    notes,
    likedByViewer: viewerId !== null && likes.some(l => l.userId === viewerId),
    rebloggedByViewer:
      viewerId !== null && reblogs.some(r => r.userId === viewerId),
  };
}

export function fullName(user: User | undefined): string {
  return user ? `${user.firstName} ${user.lastName}` : 'Unknown';
}
