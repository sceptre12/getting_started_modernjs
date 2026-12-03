import type { CommentThreadProps } from '@funglr/contract';
import { Stub } from '../stub';

export default function CommentThread({
  postId,
  postAuthorId,
  expanded = false,
}: CommentThreadProps) {
  return (
    <Stub
      name="funglr_comments/CommentThread"
      detail={`postId=${postId} postAuthorId=${postAuthorId} expanded=${String(
        expanded,
      )}`}
    />
  );
}
