export default function FollowButton(props: { userId: string }) {
  return (
    <section
      data-remote="mfe_profiles/FollowButton"
      data-userid={String(props.userId ?? '')}
    >
      mfe_profiles/FollowButton
    </section>
  );
}
