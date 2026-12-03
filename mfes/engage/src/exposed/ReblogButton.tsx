import { getPost, isReblogged, toggleReblog, useStore } from '@funglr/shared';
import { ToggleButton } from '../components/ToggleButton';
import { useSessionUserId } from '../hooks/useSessionUserId';

type ReblogState = { reblogged: boolean; ownPost: boolean };

export default function ReblogButton(props: { postId: string }) {
  const userId = useSessionUserId();
  const state = useStore(
    ['reblogs', 'posts'],
    async (): Promise<ReblogState> => {
      const post = await getPost(props.postId);
      const reblogged =
        userId === null ? false : await isReblogged(props.postId, userId);
      return { reblogged, ownPost: post?.authorId === userId };
    },
    [props.postId, userId],
  );

  // Reblog is offered only on other users' posts (28).
  const reblogged = state?.reblogged ?? false;
  const offeredTo =
    userId !== null && state !== undefined && !state.ownPost ? userId : null;

  return (
    <span
      data-remote="mfe_engage/ReblogButton"
      data-postid={String(props.postId ?? '')}
    >
      {offeredTo !== null ? (
        <ToggleButton
          label="Reblog"
          pressed={reblogged}
          onToggle={() => toggleReblog(props.postId, offeredTo)}
        />
      ) : null}
    </span>
  );
}
