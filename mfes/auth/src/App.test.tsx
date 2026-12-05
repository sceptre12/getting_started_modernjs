import { findUserByEmail, getSession, listUsers } from '@funglr/shared';
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
} from '@modern-js/runtime/router';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import App from './App';

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/signup" element={<App />} />
        <Route path="/login" element={<App />} />
        <Route path="/user/:id" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function fillSignup(email: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('First Name'), 'Ada');
  await user.type(screen.getByLabelText('Last Name'), 'Lovelace');
  await user.type(screen.getByLabelText('Email address'), email);
  await user.type(screen.getByLabelText('Password'), 'secret-pw');
  return user;
}

async function signUp(email: string) {
  const { unmount } = renderAt('/signup');
  const user = await fillSignup(email);
  await user.click(screen.getByRole('button', { name: 'Submit' }));
  await waitFor(() => expect(screen.getByTestId('where')).toBeTruthy());
  unmount();
}

describe('auth MFE signup', () => {
  it('keeps Submit disabled until every field is valid', async () => {
    renderAt('/signup');
    const submit = screen.getByRole('button', { name: 'Submit' });
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    await fillSignup('not-an-email');
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Email address'), '@x.com');
    expect((submit as HTMLButtonElement).disabled).toBe(false);
  });

  it('creates the user with a 64-hex hash, sets the session and navigates', async () => {
    renderAt('/signup');
    const user = await fillSignup('Ada@Example.com');
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(screen.getByTestId('where')).toBeTruthy());
    const stored = await findUserByEmail('ada@example.com');
    expect(stored).toBeDefined();
    expect(stored?.passwordHash).toMatch(/^[0-9a-f]{64}$/);
    expect(getSession()).toEqual({ userId: stored?.id });
    expect(screen.getByTestId('where').textContent).toBe(`/user/${stored?.id}`);
    expect(JSON.stringify(stored)).not.toContain('secret-pw');
    expect(localStorage.getItem('funglr.session')).not.toContain('secret-pw');
  });

  it('shows the duplicate text and creates nothing', async () => {
    await signUp('dup@example.com');
    localStorage.clear();
    renderAt('/signup');
    const user = await fillSignup('DUP@example.com');
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(
      await screen.findByText('That email is already in use'),
    ).toBeTruthy();
    expect(await listUsers()).toHaveLength(1);
    expect(getSession()).toBeNull();
  });
});

describe('auth MFE login', () => {
  it('logs in with the right password, sets the session and navigates', async () => {
    await signUp('log@example.com');
    localStorage.clear();
    renderAt('/login');
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Email address'), 'log@example.com');
    await user.type(screen.getByLabelText('Password'), 'secret-pw');
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    const stored = await findUserByEmail('log@example.com');
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe(
        `/user/${stored?.id}`,
      ),
    );
    expect(getSession()).toEqual({ userId: stored?.id });
  });

  it('shows LOGIN FAILED for a wrong password or unknown email', async () => {
    await signUp('bad@example.com');
    localStorage.clear();
    renderAt('/login');
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Email address'), 'bad@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('LOGIN FAILED')).toBeTruthy();
    expect(getSession()).toBeNull();

    await user.clear(screen.getByLabelText('Email address'));
    await user.type(screen.getByLabelText('Email address'), 'none@example.com');
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('LOGIN FAILED')).toBeTruthy();
    expect(getSession()).toBeNull();
  });
});
