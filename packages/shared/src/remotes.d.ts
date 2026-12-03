// Type declarations of every module exposed by the MFE remotes (contracts/mfe-interfaces.md).
// Ambient only: a consumer typechecks before any remote is built.

declare module 'mfe_entry/Home' {
  const Component: import('react').ComponentType;
  export default Component;
}
declare module 'mfe_entry/About' {
  const Component: import('react').ComponentType;
  export default Component;
}
declare module 'mfe_entry/Contact' {
  const Component: import('react').ComponentType;
  export default Component;
}
declare module 'mfe_entry/Signup' {
  const Component: import('react').ComponentType;
  export default Component;
}
declare module 'mfe_entry/Login' {
  const Component: import('react').ComponentType;
  export default Component;
}

declare module 'mfe_compose/ComposeText' {
  const Component: import('react').ComponentType;
  export default Component;
}
declare module 'mfe_compose/ComposeImage' {
  const Component: import('react').ComponentType;
  export default Component;
}
declare module 'mfe_compose/ComposeAudio' {
  const Component: import('react').ComponentType;
  export default Component;
}
declare module 'mfe_compose/ComposeBar' {
  const Component: import('react').ComponentType;
  export default Component;
}

declare module 'mfe_posts/PostCard' {
  export type PostCardProps = { postId: string; rebloggedBy?: string };
  const Component: import('react').ComponentType<PostCardProps>;
  export default Component;
}
declare module 'mfe_posts/PostPage' {
  const Component: import('react').ComponentType;
  export default Component;
}

declare module 'mfe_engage/CommentThread' {
  export type CommentThreadProps = { postId: string; expanded: boolean };
  const Component: import('react').ComponentType<CommentThreadProps>;
  export default Component;
}
declare module 'mfe_engage/LikeButton' {
  export type LikeButtonProps = { postId: string };
  const Component: import('react').ComponentType<LikeButtonProps>;
  export default Component;
}
declare module 'mfe_engage/ReblogButton' {
  export type ReblogButtonProps = { postId: string };
  const Component: import('react').ComponentType<ReblogButtonProps>;
  export default Component;
}
declare module 'mfe_engage/NotesCount' {
  export type NotesCountProps = { postId: string };
  const Component: import('react').ComponentType<NotesCountProps>;
  export default Component;
}

declare module 'mfe_profiles/Profile' {
  const Component: import('react').ComponentType;
  export default Component;
}
declare module 'mfe_profiles/People' {
  const Component: import('react').ComponentType;
  export default Component;
}
declare module 'mfe_profiles/FollowButton' {
  export type FollowButtonProps = { userId: string };
  const Component: import('react').ComponentType<FollowButtonProps>;
  export default Component;
}

declare module 'mfe_feed/Dashboard' {
  const Component: import('react').ComponentType;
  export default Component;
}
