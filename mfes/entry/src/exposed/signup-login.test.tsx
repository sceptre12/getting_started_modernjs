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
  return <p data-testid="where">{location.pathname}</p>;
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
});
