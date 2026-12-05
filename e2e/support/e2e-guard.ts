// Typed entry of the spec guard; the logic and the CLI live in e2e-guard.mjs
// (`node e2e/support/e2e-guard.mjs <spec>...`).
export {
  BANNED,
  findViolations,
  runGuard,
  stripComments,
} from './e2e-guard.mjs';
