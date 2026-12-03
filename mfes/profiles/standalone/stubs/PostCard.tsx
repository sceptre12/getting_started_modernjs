import { getPost, getUser, useStore } from '@funglr/shared';

/** Stand-in for mfe_posts/PostCard: renders the card fields of contracts/ui-names.md. */
export default function PostCard(props: {
  postId: string;
  rebloggedBy?: string;
}) {
  const { postId, rebloggedBy } = props;
  const data = useStore(
    ['posts', 'users'],
    async () => {
      const post = await getPost(postId);
      if (!post) {
        return undefined;
      }
      const author = await getUser(post.authorId);
      const reblogger = rebloggedBy ? await getUser(rebloggedBy) : undefined;
      return { post, author, reblogger };
    },
    [postId, rebloggedBy],
  );

  if (!data) {
    return (
      <section
        data-stub="mfe_posts/PostCard"
        data-postid={String(postId ?? '')}
        data-rebloggedby={String(rebloggedBy ?? '')}
      />
    );
  }
  const { post, author, reblogger } = data;
  return (
    <article
      data-stub="mfe_posts/PostCard"
      data-postid={post.id}
      data-rebloggedby={String(rebloggedBy ?? '')}
    >
      {reblogger ? (
        <p>{`Reblogged by ${reblogger.firstName} ${reblogger.lastName}`}</p>
      ) : null}
      <h2>{post.title}</h2>
      <h3>{post.subject}</h3>
      <p>{post.body}</p>
      <p>
        {author ? `Source ${author.firstName} ${author.lastName}` : 'Source'}
      </p>
    </article>
  );
}
