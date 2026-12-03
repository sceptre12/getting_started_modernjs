import { Suspense } from 'react';
import {
  SHARED_INSTANCE_ID,
  incrementCounter,
  useCounter,
} from '@funglr/shared';
import { lazyRemote } from '../../remote';

const First = lazyRemote('mfe_entry/Home');
const Second = lazyRemote('mfe_compose/ComposeBar');

// Temporary route for the unit u3 probe (st9 replaces src/**): two remotes read the shared counter of
// @funglr/shared; the shell increments it and every reader must show the same value.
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
