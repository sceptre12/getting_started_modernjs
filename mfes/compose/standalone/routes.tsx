import { Route, Routes } from '@modern-js/runtime/router';
import ComposeText from '../src/exposed/ComposeText';
import ComposeImage from '../src/exposed/ComposeImage';
import ComposeAudio from '../src/exposed/ComposeAudio';
import Dashboard from './stubs/Dashboard';

/** Routes this package mounts when it runs on its own (`pnpm --filter @funglr/mfe-compose dev|serve`). */
export function StandaloneRoutes() {
  return (
    <Routes>
      <Route path="/compose/text" element={<ComposeText />} />
      <Route path="/compose/image" element={<ComposeImage />} />
      <Route path="/compose/audio" element={<ComposeAudio />} />
      <Route path="/dashboard" element={<Dashboard />} />
    </Routes>
  );
}
