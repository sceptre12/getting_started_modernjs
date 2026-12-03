// Prop types of every exposed module (architecture section 3). Changing one
// is a contract change. Page modules take no props.
import type { PostKind, TimelineItem } from './types';

export type PageProps = Record<string, never>;

/** funglr_compose/ComposePage */
export interface ComposePageProps {
  kind: PostKind;
}

/** funglr_compose/ComposeBar */
export type ComposeBarProps = Record<string, never>;

/** funglr_posts/PostList */
export interface PostListProps {
  items: TimelineItem[];
  emptyText?: string;
}

/** funglr_posts/PostCard */
export interface PostCardProps {
  item: TimelineItem;
  expanded?: boolean;
}

/** funglr_comments/CommentThread */
export interface CommentThreadProps {
  postId: string;
  postAuthorId: string;
  expanded?: boolean;
}

/** funglr_welcome/LogOutButton */
export type LogOutButtonProps = Record<string, never>;
