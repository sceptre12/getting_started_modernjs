// Ambient declarations for the federation remotes a consumer MFE loads
// (contracts/mfe-interface.md MF-8). Props follow MF-3. `dts` is off (TC-10).
declare module 'mfe_post/PostCard' {
  import type { ComponentType } from 'react';

  const PostCard: ComponentType<{
    postId: string;
    rebloggedByUserId?: string;
    expanded?: boolean;
  }>;
  export default PostCard;
}

declare module 'mfe_comments/Comments' {
  import type { ComponentType } from 'react';

  const Comments: ComponentType<{ postId: string; expanded?: boolean }>;
  export default Comments;
}

declare module 'mfe_compose/ComposeBar' {
  import type { ComponentType } from 'react';

  const ComposeBar: ComponentType;
  export default ComposeBar;
}
