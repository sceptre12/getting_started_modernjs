import { render } from '@testing-library/react';
import { MemoryRouter, useLocation } from '@modern-js/runtime/router';
import { createUser, setSession } from '@funglr/shared';
import { Shell } from './components/Shell';

function Where() {
  return <output data-testid="where">{useLocation().pathname}</output>;
}

export function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Shell />
      <Where />
    </MemoryRouter>,
  );
}

export async function loginAsNewUser(): Promise<string> {
  const user = await createUser({
    firstName: 'Ada',
    lastName: 'Fungi',
    email: 'ada@example.com',
    password: 'secret1',
  });
  setSession(user.id);
  return user.id;
}
