import { Suspense } from 'react';
import { lazyRemote } from '../remote';

const Home = lazyRemote('mfe_entry/Home');

// Spike: the shell loads one remote (mfe_entry/Home) from its own production build.
export default function Index() {
  return (
    <Suspense fallback={<p>loading mfe_entry/Home</p>}>
      <Home />
    </Suspense>
  );
}
