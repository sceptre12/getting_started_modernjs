import { useCounter } from '@funglr/shared';

export default function Home() {
  const count = useCounter();
  return (
    <section data-remote="mfe_entry/Home">
      mfe_entry/Home <output data-counter>{count}</output>
    </section>
  );
}
