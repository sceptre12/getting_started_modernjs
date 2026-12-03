import { Suspense } from 'react';
import {
  SHARED_INSTANCE_ID,
  incrementCounter,
  useCounter,
} from '@funglr/shared';
import { lazyRemote } from '../../remote';

const First = lazyRemote('mfe_entry/Home');
const Second = lazyRemote('mfe_compose/ComposeBar');

// A manual and probe page: it renders two remotes that read one shared counter from @funglr/shared, kept to
// show the singleton (the shell increments it and every reader shows the same value). Nothing in the test
// suite reads it except its own unit test, src/__tests__/probe-route.test.ts; the singleton e2e probe was a
// temporary spec and is no longer in the tree. Delete it with the placeholder shell when the final shell
// lands in st9, together with src/__tests__/probe-route.test.ts.
export default function Probe() {
  const count = useCounter();
  return (
    <section>
      <h1>probe</h1>
      <p>
        shell counter <output data-testid="shell-counter">{count}</output>
      </p>
      <p>
        shared instance{' '}
        <output data-testid="shell-instance">{SHARED_INSTANCE_ID}</output>
      </p>
      <button type="button" onClick={() => incrementCounter()}>
        increment shared counter
      </button>
      <Suspense fallback={<p>loading remotes</p>}>
        <First />
        <Second />
      </Suspense>
    </section>
  );
}
