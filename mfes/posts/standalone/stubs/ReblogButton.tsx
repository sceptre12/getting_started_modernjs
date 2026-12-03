export default function ReblogButton(props: { postId: string }) {
  return (
    <button type="button" aria-pressed={false} data-postid={props.postId}>
      Reblog
    </button>
  );
}
