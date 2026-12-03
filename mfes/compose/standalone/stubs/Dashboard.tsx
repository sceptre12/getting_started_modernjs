import {
  getUser,
  listPostsByAuthor,
  getSessionUserId,
  useStore,
} from '@funglr/shared';
import ComposeBar from '../../src/exposed/ComposeBar';

type Row = { id: string; title: string; byline: string };

async function loadRows(): Promise<Row[]> {
  const userId = getSessionUserId();
  if (!userId) {
    return [];
  }
  const [user, posts] = await Promise.all([
    getUser(userId),
    listPostsByAuthor(userId),
  ]);
  const name = user ? `${user.firstName} ${user.lastName}` : '';
  return [...posts]
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(post => ({
      id: post.id,
      title: post.title,
      byline: `Source ${name}`,
    }));
}

export default function Dashboard() {
  const rows = useStore(['posts', 'users'], loadRows);
  return (
    <section data-stub="mfe_feed/Dashboard">
      <h1>Dashboard</h1>
      <ComposeBar />
      {(rows ?? []).map(row => (
        <article key={row.id}>
          <h2>{row.title}</h2>
          <p>{row.byline}</p>
        </article>
      ))}
    </section>
  );
}
