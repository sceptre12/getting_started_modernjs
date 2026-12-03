import { useEffect, useState } from 'react';
import {
  deletePost,
  getPost,
  getSessionUserId,
  getUser,
  useStore,
} from '@funglr/shared';
import CommentThread from 'mfe_engage/CommentThread';
import LikeButton from 'mfe_engage/LikeButton';
import NotesCount from 'mfe_engage/NotesCount';
import ReblogButton from 'mfe_engage/ReblogButton';
import { loadCardData } from './loadCardData';
import type { CardData } from './loadCardData';

type Props = { postId: string; rebloggedBy?: string; expanded: boolean };

function useFileUrl(file: { blob: Blob } | undefined): string | undefined {
  const [url, setUrl] = useState<string | undefined>(undefined);
  const blob = file?.blob;
  useEffect(() => {
    if (!blob || typeof window.URL.createObjectURL !== 'function') {
      setUrl(undefined);
      return undefined;
    }
    const made = window.URL.createObjectURL(blob);
    setUrl(made);
    return () => window.URL.revokeObjectURL(made);
  }, [blob]);
  return url;
}

/** The post card shared by the exposed PostCard (collapsed thread) and PostPage (expanded thread). */
export function PostCardView({ postId, rebloggedBy, expanded }: Props) {
  const data = useStore(['posts', 'users'], () =>
    loadCardData({ getPost, getUser, getSessionUserId }, postId, rebloggedBy),
  ) as CardData | null | undefined;
  const fileUrl = useFileUrl(data?.post.file);

  if (!data) {
    return null;
  }
  const { post, authorName, rebloggerName, isAuthor } = data;

  return (
    <article data-remote="mfe_posts/PostCard" data-postid={post.id}>
      {rebloggerName !== undefined && <p>Reblogged by {rebloggerName}</p>}
      <h2>{post.title}</h2>
      <p>{post.subject}</p>
      <p>Source {authorName}</p>
      <p>{post.body}</p>
      {post.kind === 'image' && fileUrl && (
        <img src={fileUrl} alt={post.title} />
      )}
      {post.kind === 'audio' && fileUrl && <audio controls src={fileUrl} />}
      <NotesCount postId={post.id} />
      <LikeButton postId={post.id} />
      <ReblogButton postId={post.id} />
      {isAuthor && (
        <button
          type="button"
          onClick={() => {
            deletePost(post.id).catch(() => undefined);
          }}
        >
          Delete post
        </button>
      )}
      <CommentThread postId={post.id} expanded={expanded} />
    </article>
  );
}
