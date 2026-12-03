import { getAll, useLiveQuery, type Post, type User } from '@funglr/contract';
import CommentThread from '../exposed/CommentThread';

interface Summary {
  posts: Post[];
  authors: Record<string, string>;
}

async function loadSummary(): Promise<Summary> {
  const [posts, users] = await Promise.all([getAll('posts'), getAll('users')]);
  const byId = new Map<string, User>(users.map(u => [u.id, u]));
  const authors: Record<string, string> = {};
  for (const p of posts) {
    const u = byId.get(p.authorId);
    authors[p.id] = u ? `${u.firstName} ${u.lastName}` : 'Unknown user';
  }
  return {
    posts: [...posts].sort((a, b) => b.createdAt - a.createdAt),
    authors,
  };
}

// Standalone home of mfe-comments: a minimal post summary rendered here from
// contract data (title and author name only, no card and no posts remote),
// each with its CommentThread.
export default function CommentsStandaloneRoute() {
  const summary = useLiveQuery(['posts', 'users'], loadSummary, []);
  if (!summary) {
    return <p>Loading...</p>;
  }
  if (summary.posts.length === 0) {
    return <p>No posts yet. Use "Seed demo data" above.</p>;
  }
  return (
    <>
      {summary.posts.map(post => (
        <article key={post.id}>
          <h2>{post.title}</h2>
          <p>By {summary.authors[post.id]}</p>
          <CommentThread postId={post.id} postAuthorId={post.authorId} />
        </article>
      ))}
    </>
  );
}
