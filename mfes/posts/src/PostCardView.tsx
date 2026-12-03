import { useEffect, useRef, useState } from 'react';
import {
  deletePost,
  getPost,
  getSessionUserId,
  getUser,
  onSession,
  useStore,
} from '@funglr/shared';
import CommentThread from 'mfe_engage/CommentThread';
import LikeButton from 'mfe_engage/LikeButton';
import NotesCount from 'mfe_engage/NotesCount';
import ReblogButton from 'mfe_engage/ReblogButton';
import { loadCardData } from './loadCardData';

type Props = { postId: string; rebloggedBy?: string; expanded: boolean };

type CardFile = { name: string; mime: string; size: number; blob: Blob };

/** A reload returns a fresh Blob for the same stored file; key on the file's identity, not the Blob object. */
const fileKey = (
  postId: string | undefined,
  file: CardFile | undefined,
): string | null =>
  file
    ? `${postId}\u0000${file.name}\u0000${file.mime}\u0000${file.size}`
    : null;

function useFileUrl(
  postId: string | undefined,
  file: CardFile | undefined,
): string | undefined {
  const [made, setMade] = useState<{ key: string; url: string } | undefined>(
    undefined,
  );
  const key = fileKey(postId, file);
  const blobRef = useRef<Blob | undefined>(undefined);
  blobRef.current = file?.blob;
  useEffect(() => {
    const blob = blobRef.current;
    if (
      key === null ||
      !blob ||
      typeof window.URL.createObjectURL !== 'function'
    ) {
      setMade(undefined);
      return undefined;
    }
    const url = window.URL.createObjectURL(blob);
    setMade({ key, url });
    return () => window.URL.revokeObjectURL(url);
  }, [key]);
  // never hand the previous post's URL to the new post for the render before the effect runs
  return made && made.key === key ? made.url : undefined;
}

/** The signed-in user id, kept current from the contract's funglr:session event; undefined until the first event. */
function useLiveSession(): string | null | undefined {
  const [session, setSession] = useState<string | null | undefined>(undefined);
  useEffect(() => onSession(d => setSession(d.userId)), []);
  return session;
}

/** The post card shared by the exposed PostCard (collapsed thread) and PostPage (expanded thread). */
export function PostCardView({ postId, rebloggedBy, expanded }: Props) {
  const data = useStore(
    ['posts', 'users'],
    () =>
      loadCardData({ getPost, getUser, getSessionUserId }, postId, rebloggedBy),
    [postId, rebloggedBy],
  );
  const fileUrl = useFileUrl(data?.post.id, data?.post.file);
  const liveSession = useLiveSession();

  if (!data) {
    return null;
  }
  const { post, authorName, rebloggerName } = data;
  const isAuthor =
    liveSession === undefined
      ? data.isAuthor
      : liveSession !== null && liveSession === post.authorId;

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
