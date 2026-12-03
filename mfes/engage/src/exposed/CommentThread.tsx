import { getPost, getUser, listComments, useStore } from '@funglr/shared';
import { CommentForm } from '../components/CommentForm';
import { CommentList, type CommentRow } from '../components/CommentList';
import { useSessionUserId } from '../hooks/useSessionUserId';

type Thread = { rows: CommentRow[]; postAuthorId: string | undefined };

async function loadThread(postId: string): Promise<Thread> {
  const [comments, post] = await Promise.all([
    listComments(postId),
    getPost(postId),
  ]);
  const rows = await Promise.all(
    comments.map(async comment => {
      const author = await getUser(comment.authorId);
      const name = author ? `${author.firstName} ${author.lastName}` : '';
      return { comment, name };
    }),
  );
  return { rows, postAuthorId: post?.authorId };
}

export default function CommentThread(props: {
  postId: string;
  expanded: boolean;
}) {
  const userId = useSessionUserId();
  // Keyed so a new post or user starts from an empty thread, not the last one's.
  return (
    <CommentThreadBody
      key={`${props.postId}:${userId ?? ''}`}
      {...props}
      userId={userId}
    />
  );
}

function CommentThreadBody(props: {
  postId: string;
  expanded: boolean;
  userId: string | null;
}) {
  const { userId } = props;
  const thread = useStore(
    ['comments', 'users', 'posts'],
    () => loadThread(props.postId),
    [props.postId],
  );

  return (
    <section
      data-remote="mfe_engage/CommentThread"
      data-postid={String(props.postId ?? '')}
      data-expanded={String(props.expanded ?? '')}
    >
      <CommentForm postId={props.postId} userId={userId} />
      <CommentList
        key={props.postId}
        rows={thread?.rows ?? []}
        userId={userId}
        postAuthorId={thread?.postAuthorId}
        expanded={props.expanded === true}
      />
    </section>
  );
}
