import type { AuthState } from '../auth';

export const FOOTER_TEXT = '© Copyright 2058, Funglr Corporation';

// Shown logged out only (contracts/a11y-names.md).
export function Footer({ auth }: { auth: AuthState }) {
  if (auth.status !== 'out') {
    return null;
  }
  return (
    <footer>
      <p>{FOOTER_TEXT}</p>
    </footer>
  );
}
