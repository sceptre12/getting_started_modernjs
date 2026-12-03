import {
  fireEvent,
  render,
  screen,
  waitFor,
  cleanup,
} from '@testing-library/react';
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigationType,
} from '@modern-js/runtime/router';
import { beforeEach, describe, expect, it, vi, afterEach } from 'vitest';
import Signup from './Signup';
import Login from './Login';

afterEach(cleanup);

const shared = vi.hoisted(() => ({
  createUser: vi.fn(),
  verifyLogin: vi.fn(),
  setSession: vi.fn(),
}));
vi.mock('@funglr/shared', () => shared);

function Where() {
  const location = useLocation();
  const navigationType = useNavigationType();
  return (
    <>
      <p data-testid="where">{location.pathname}</p>
      <p data-testid="how">{navigationType}</p>
    </>
  );
}

function mountAt(path: string, Page: () => JSX.Element) {
  return render(
    <MemoryRouter initialEntries={['/home', path]} initialIndex={1}>
      <Routes>
        <Route path="/signup" element={<Page />} />
        <Route path="/login" element={<Page />} />
        <Route path="/user/:userId" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function submit(): HTMLButtonElement {
  return screen.getByRole('button', { name: 'Submit' });
}

function form(): HTMLFormElement {
  return submit().closest('form') as HTMLFormElement;
}

/** [label, id and name, type, value, autocomplete] of each input, as Field must render them. */
type InputRow = [string, string, string, string, string];

function expectInputs(rows: InputRow[]) {
  for (const [label, id, kind, value, autoComplete] of rows) {
    const field: HTMLInputElement = screen.getByLabelText(label);
    expect(field.id).toBe(id);
    expect(field.name).toBe(id);
    expect(field.getAttribute('type')).toBe(kind);
    expect(field.value).toBe(value);
    expect(field.getAttribute('autocomplete')).toBe(autoComplete);
  }
}

/** A promise that stays pending, so the form stays busy for the whole test. */
function pending<T>(): Promise<T> {
  return new Promise<T>(() => undefined);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Signup', () => {
  function fillAll() {
    type('First Name', 'Ada');
    type('Last Name', 'Lovelace');
    type('Email address', 'ada@example.com');
    type('Password', 'secret');
  }

  it('keeps Submit natively disabled until the form is valid', () => {
    mountAt('/signup', Signup);
    expect(submit().disabled).toBe(true);
    type('First Name', 'Ada');
    type('Last Name', 'Lovelace');
    type('Email address', 'ada@example.com');
    expect(submit().disabled).toBe(true);
    type('Password', 'secret');
    expect(submit().disabled).toBe(false);
  });

  it('creates the user, starts the session and lands on /user/<id>', async () => {
    shared.createUser.mockResolvedValue({ id: 'u-1' });
    mountAt('/signup', Signup);
    fillAll();
    fireEvent.click(submit());
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe('/user/u-1'),
    );
    expect(shared.createUser).toHaveBeenCalledWith({
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@example.com',
      password: 'secret',
    });
    expect(shared.setSession).toHaveBeenCalledWith('u-1');
  });

  it('shows an alert for a duplicate email and starts no session', async () => {
    shared.createUser.mockResolvedValue('EMAIL_IN_USE');
    mountAt('/signup', Signup);
    fillAll();
    fireEvent.click(submit());
    const alert = await screen.findByRole('alert');
    expect((alert.textContent ?? '').length).toBeGreaterThan(0);
    expect(shared.setSession).not.toHaveBeenCalled();
    expect(screen.queryByTestId('where')).toBeNull();
  });

  it('names the duplicate email in the alert and frees Submit again', async () => {
    shared.createUser.mockResolvedValue('EMAIL_IN_USE');
    mountAt('/signup', Signup);
    fillAll();
    fireEvent.click(submit());
    expect((await screen.findByRole('alert')).textContent).toBe(
      'That email address is already registered.',
    );
    await waitFor(() => expect(submit().disabled).toBe(false));
  });

  it('shows a generic failure when createUser throws, then clears it on retry', async () => {
    shared.createUser.mockRejectedValueOnce(new Error('storage down'));
    mountAt('/signup', Signup);
    fillAll();
    fireEvent.click(submit());
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Sign up failed. Please try again.',
    );
    expect(shared.setSession).not.toHaveBeenCalled();
    await waitFor(() => expect(submit().disabled).toBe(false));
    shared.createUser.mockReturnValueOnce(pending());
    fireEvent.click(submit());
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('trims the names and the email before createUser, but not the password', async () => {
    shared.createUser.mockResolvedValue({ id: 'u-3' });
    mountAt('/signup', Signup);
    type('First Name', '  Ada ');
    type('Last Name', ' Lovelace  ');
    type('Email address', '  ada@example.com ');
    type('Password', ' secret ');
    fireEvent.click(submit());
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe('/user/u-3'),
    );
    expect(shared.createUser).toHaveBeenCalledWith({
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@example.com',
      password: ' secret ',
    });
  });

  it('replaces the /signup history entry when it lands on /user/<id>', async () => {
    shared.createUser.mockResolvedValue({ id: 'u-1' });
    mountAt('/signup', Signup);
    fillAll();
    fireEvent.click(submit());
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe('/user/u-1'),
    );
    expect(screen.getByTestId('how').textContent).toBe('REPLACE');
  });

  it('prevents the native submit, ignores an invalid form and submits once while busy', async () => {
    shared.createUser.mockReturnValue(pending());
    mountAt('/signup', Signup);
    expect(fireEvent.submit(form())).toBe(false);
    expect(shared.createUser).not.toHaveBeenCalled();
    fillAll();
    expect(fireEvent.submit(form())).toBe(false);
    expect(submit().disabled).toBe(true);
    fireEvent.submit(form());
    expect(shared.createUser).toHaveBeenCalledTimes(1);
  });

  it('passes id, name, type, value and autocomplete through to each input', () => {
    mountAt('/signup', Signup);
    fillAll();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Sign Up',
    );
    expectInputs([
      ['First Name', 'firstName', 'text', 'Ada', 'given-name'],
      ['Last Name', 'lastName', 'text', 'Lovelace', 'family-name'],
      ['Email address', 'email', 'email', 'ada@example.com', 'email'],
      ['Password', 'password', 'password', 'secret', 'new-password'],
    ]);
  });
});

describe('Login', () => {
  function fillAll(password = 'secret') {
    type('Email address', 'ada@example.com');
    type('Password', password);
  }

  it('keeps Submit disabled until both fields are valid', () => {
    mountAt('/login', Login);
    expect(submit().disabled).toBe(true);
    type('Email address', 'ada@example.com');
    expect(submit().disabled).toBe(true);
    type('Password', 'secret');
    expect(submit().disabled).toBe(false);
  });

  it('keeps Submit disabled for a malformed email with a password', () => {
    mountAt('/login', Login);
    type('Email address', 'not-an-email');
    type('Password', 'secret');
    expect(submit().disabled).toBe(true);
    type('Email address', 'ada@example.com');
    expect(submit().disabled).toBe(false);
  });

  it('shows LOGIN FAILED for wrong credentials', async () => {
    shared.verifyLogin.mockResolvedValue(null);
    mountAt('/login', Login);
    fillAll('wrong');
    fireEvent.click(submit());
    expect((await screen.findByText('LOGIN FAILED')).getAttribute('role')).toBe(
      'alert',
    );
    expect(shared.setSession).not.toHaveBeenCalled();
  });

  it('starts the session and lands on /user/<id> for right credentials', async () => {
    shared.verifyLogin.mockResolvedValue({ id: 'u-2' });
    mountAt('/login', Login);
    fillAll();
    fireEvent.click(submit());
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe('/user/u-2'),
    );
    expect(shared.verifyLogin).toHaveBeenCalledWith(
      'ada@example.com',
      'secret',
    );
    expect(shared.setSession).toHaveBeenCalledWith('u-2');
  });

  it('shows LOGIN FAILED when verifyLogin throws, then clears it on retry', async () => {
    shared.verifyLogin.mockRejectedValueOnce(new Error('storage down'));
    mountAt('/login', Login);
    fillAll();
    fireEvent.click(submit());
    expect((await screen.findByRole('alert')).textContent).toBe('LOGIN FAILED');
    expect(shared.setSession).not.toHaveBeenCalled();
    await waitFor(() => expect(submit().disabled).toBe(false));
    shared.verifyLogin.mockReturnValueOnce(pending());
    fireEvent.click(submit());
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('sends the email without surrounding spaces and the password as typed to verifyLogin', async () => {
    shared.verifyLogin.mockResolvedValue({ id: 'u-2' });
    mountAt('/login', Login);
    type('Email address', '  ada@example.com ');
    type('Password', ' secret ');
    fireEvent.click(submit());
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe('/user/u-2'),
    );
    expect(shared.verifyLogin).toHaveBeenCalledWith(
      'ada@example.com',
      ' secret ',
    );
  });

  it('replaces the /login history entry when it lands on /user/<id>', async () => {
    shared.verifyLogin.mockResolvedValue({ id: 'u-2' });
    mountAt('/login', Login);
    fillAll();
    fireEvent.click(submit());
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe('/user/u-2'),
    );
    expect(screen.getByTestId('how').textContent).toBe('REPLACE');
  });

  it('prevents the native submit, ignores an invalid form and submits once while busy', async () => {
    shared.verifyLogin.mockReturnValue(pending());
    mountAt('/login', Login);
    expect(fireEvent.submit(form())).toBe(false);
    expect(shared.verifyLogin).not.toHaveBeenCalled();
    fillAll();
    expect(fireEvent.submit(form())).toBe(false);
    expect(submit().disabled).toBe(true);
    fireEvent.submit(form());
    expect(shared.verifyLogin).toHaveBeenCalledTimes(1);
  });

  it('passes id, name, type, value and autocomplete through to each input', () => {
    mountAt('/login', Login);
    fillAll();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Login');
    expectInputs([
      ['Email address', 'email', 'email', 'ada@example.com', 'email'],
      ['Password', 'password', 'password', 'secret', 'current-password'],
    ]);
  });
});
