import { afterEach, describe, expect, it } from 'vitest';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
} from '@modern-js/runtime/router';
import { count, getSession, startSession } from '@funglr/contract';
import AboutPage from '../src/exposed/AboutPage';
import ContactPage from '../src/exposed/ContactPage';
import HomePage from '../src/exposed/HomePage';
import LoginPage from '../src/exposed/LoginPage';
import LogOutButton from '../src/exposed/LogOutButton';
import SignupPage from '../src/exposed/SignupPage';
import { createUser } from '../src/auth';
import { resetStorage } from './helpers';

afterEach(async () => {
  cleanup();
  await resetStorage();
});

function Where() {
  const location = useLocation();
  return <p>at {location.pathname}</p>;
}

function renderAt(path: string, element: JSX.Element) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={path} element={element} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );
}

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = () => screen.getByRole('button', { name: 'Submit' });

describe('public pages (5)', () => {
  it.each([
    ['Home', HomePage],
    ['About', AboutPage],
    ['Contact', ContactPage],
  ])('%s shows a heading with its name and some text', (name, Page) => {
    renderAt('/x', <Page />);
    expect(screen.getByRole('heading', { name })).toBeTruthy();
    expect(
      (document.querySelector('p')?.textContent ?? '').length,
    ).toBeGreaterThan(20);
  });
});

describe('SignupPage (8, 9, 10)', () => {
  it('Submit stays disabled until all fields are filled and the email is valid', () => {
    renderAt('/signup', <SignupPage />);
    expect((submit() as HTMLButtonElement).disabled).toBe(true);
    type('First Name', 'Ada');
    type('Last Name', 'Lovelace');
    type('Password', 'pw');
    type('Email address', 'not-an-email');
    expect((submit() as HTMLButtonElement).disabled).toBe(true);
    type('Email address', 'ada@example.com');
    expect((submit() as HTMLButtonElement).disabled).toBe(false);
    type('Password', '');
    expect((submit() as HTMLButtonElement).disabled).toBe(true);
  });

  it('creates the user, starts the session and lands on /user/<id>', async () => {
    renderAt('/signup', <SignupPage />);
    type('First Name', 'Ada');
    type('Last Name', 'Lovelace');
    type('Email address', 'ada@example.com');
    type('Password', 'pw');
    fireEvent.click(submit());
    await waitFor(() => expect(getSession()).not.toBeNull());
    const id = getSession()?.userId ?? '';
    await screen.findByText(`at /user/${id}`);
    expect(await count('users')).toBe(1);
  });

  it('shows an error for a used email and creates nothing', async () => {
    await createUser({
      firstName: 'Old',
      lastName: 'Timer',
      email: 'ada@example.com',
      password: 'x',
    });
    renderAt('/signup', <SignupPage />);
    type('First Name', 'Ada');
    type('Last Name', 'Lovelace');
    type('Email address', 'ADA@example.com');
    type('Password', 'pw');
    fireEvent.click(submit());
    await screen.findByRole('alert');
    expect(screen.getByRole('alert').textContent).toMatch(/already exists/);
    expect(await count('users')).toBe(1);
    expect(getSession()).toBeNull();
    expect(screen.queryByText(/^at \/user/)).toBeNull();
  });
});

describe('LoginPage (11, 12)', () => {
  const ada = {
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'ada@example.com',
    password: 'pw',
  };

  it('asks for Email address and Password; Submit needs both valid', () => {
    renderAt('/login', <LoginPage />);
    expect(screen.queryByLabelText('First Name')).toBeNull();
    expect((submit() as HTMLButtonElement).disabled).toBe(true);
    type('Email address', 'ada@example.com');
    expect((submit() as HTMLButtonElement).disabled).toBe(true);
    type('Password', 'pw');
    expect((submit() as HTMLButtonElement).disabled).toBe(false);
    type('Email address', 'ada@');
    expect((submit() as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows LOGIN FAILED for a wrong password or unknown email', async () => {
    await createUser(ada);
    renderAt('/login', <LoginPage />);
    type('Email address', 'ada@example.com');
    type('Password', 'wrong');
    fireEvent.click(submit());
    expect((await screen.findByRole('alert')).textContent).toBe('LOGIN FAILED');
    expect(getSession()).toBeNull();
    type('Email address', 'nobody@example.com');
    type('Password', 'pw');
    await waitFor(() =>
      expect((submit() as HTMLButtonElement).disabled).toBe(false),
    );
    fireEvent.click(submit());
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(getSession()).toBeNull();
  });

  it('a right login starts the session and lands on /user/<id>', async () => {
    const created = await createUser(ada);
    expect(created.ok).toBe(true);
    renderAt('/login', <LoginPage />);
    type('Email address', 'Ada@Example.com');
    type('Password', 'pw');
    fireEvent.click(submit());
    const id = created.ok ? created.user.id : '';
    await screen.findByText(`at /user/${id}`);
    expect(getSession()?.userId).toBe(id);
  });
});

describe('LogOutButton (13)', () => {
  it('ends the session and navigates to /home', async () => {
    startSession('u-1');
    renderAt('/user/u-1', <LogOutButton />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Log Out' }));
    });
    expect(getSession()).toBeNull();
    await screen.findByText('at /home');
  });
});
