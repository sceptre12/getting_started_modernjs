import type { TimelineItem } from '@funglr/contract';

// Stands in for every funglr_<mfe>/<Exposed> remote module in unit tests.
// When given timeline items (funglr_posts/PostList) it lists them.
export default function RemoteStub({ items }: { items?: TimelineItem[] }) {
  return (
    <div>
      remote module stub
      {items ? (
        <ol aria-label="stub items">
          {items.map(item => (
            <li key={`${item.rebloggedBy?.id ?? 'post'}:${item.post.id}`}>
              {item.post.title}
              {item.rebloggedBy ? ` (reblogged by ${item.rebloggedBy.id})` : ''}
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
