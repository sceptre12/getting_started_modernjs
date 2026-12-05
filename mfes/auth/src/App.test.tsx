import {
  DATA_CHANGED_EVENT,
  SESSION_CHANGED_EVENT,
  SESSION_KEY,
  findUserByEmail,
  getSession,
  listUsers,
} from '@funglr/shared';
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
} from '@modern-js/runtime/router';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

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
        <Route path="/user/:userId" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );
}

interface SeenEvent {
  type: string;
  detail: unknown;
}

const stopCapture: (() => void)[] = [];

afterEach(() => {
  stopCapture.splice(0).forEach(stop => stop());
});

// Records every funglr event (contracts/events.md EV-1) dispatched on window.
function captureEvents(): SeenEvent[] {
  const seen: SeenEvent[] = [];
  const handler = (event: Event) => {
    seen.push({
      type: event.type,
      detail: (event as CustomEvent<unknown>).detail,
    });
  };
  [DATA_CHANGED_EVENT, SESSION_CHANGED_EVENT].forEach(name => {
    window.addEventListener(name, handler);
    stopCapture.push(() => window.removeEventListener(name, handler));
  });
  return seen;
}

function expectNoPasswordIn(seen: SeenEvent[], password: string) {
  seen.forEach(event => {
    expect(JSON.stringify(event.detail)).not.toContain(password);
  });
}

// Only the session key of contracts/storage.md ST-4 is in web storage.
function expectOnlySessionKey(userId: string | undefined) {
  expect(localStorage.length).toBe(1);
  expect(localStorage.key(0)).toBe(SESSION_KEY);
  expect(localStorage.getItem(SESSION_KEY)).toBe(JSON.stringify({ userId }));
  expect(sessionStorage.length).toBe(0);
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
    const seen = captureEvents();
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(screen.getByTestId('where')).toBeTruthy());
    const stored = await findUserByEmail('ada@example.com');
    expect(stored).toBeDefined();
    expect(stored?.passwordHash).toMatch(/^[0-9a-f]{64}$/);
    expect(getSession()).toEqual({ userId: stored?.id });
    expect(screen.getByTestId('where').textContent).toBe(`/user/${stored?.id}`);
    expect(JSON.stringify(stored)).not.toContain('secret-pw');
    expect(localStorage.getItem('funglr.session')).not.toContain('secret-pw');
    expect(seen).toContainEqual({
      type: SESSION_CHANGED_EVENT,
      detail: { userId: stored?.id },
    });
    expectNoPasswordIn(seen, 'secret-pw');
    expectOnlySessionKey(stored?.id);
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
    const seen = captureEvents();
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    const stored = await findUserByEmail('log@example.com');
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe(
        `/user/${stored?.id}`,
      ),
    );
    expect(getSession()).toEqual({ userId: stored?.id });
    expect(seen).toContainEqual({
      type: SESSION_CHANGED_EVENT,
      detail: { userId: stored?.id },
    });
    expectNoPasswordIn(seen, 'secret-pw');
  });

  it('keeps the session only in the shared key, so it survives a re-render', async () => {
    await signUp('keep@example.com');
    localStorage.clear();
    const { unmount } = renderAt('/login');
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Email address'), 'keep@example.com');
    await user.type(screen.getByLabelText('Password'), 'secret-pw');
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    const stored = await findUserByEmail('keep@example.com');
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe(
        `/user/${stored?.id}`,
      ),
    );
    expectOnlySessionKey(stored?.id);

    // Reload stand-in: unmount the app and render it again from scratch.
    unmount();
    renderAt('/login');
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy();
    expect(getSession()).toEqual({ userId: stored?.id });
    expectOnlySessionKey(stored?.id);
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
