import { useCounter } from '@funglr/shared';

export default function ComposeBar() {
  const count = useCounter();
  return (
    <section data-remote="mfe_compose/ComposeBar">
      mfe_compose/ComposeBar <output data-counter>{count}</output>
    </section>
  );
}
