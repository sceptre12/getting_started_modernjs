import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import { describe, expect, it, vi, afterEach } from 'vitest';
import Home from './Home';
import About from './About';
import Contact from './Contact';
import Signup from './Signup';
import Login from './Login';

afterEach(cleanup);

vi.mock('@funglr/shared', () => ({
  createUser: vi.fn(),
  verifyLogin: vi.fn(),
  setSession: vi.fn(),
}));

function mount(ui: JSX.Element) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('mfe_entry static pages', () => {
  it.each([
    ['Home', Home],
    ['About', About],
    ['Contact', Contact],
  ])('%s renders a heading with the page name and some text', (name, Page) => {
    const { container } = mount(<Page />);
    expect(screen.getByRole('heading', { level: 1, name })).not.toBeNull();
    expect(
      container.querySelector(`[data-remote="mfe_entry/${name}"]`),
    ).not.toBeNull();
    expect((container.textContent ?? '').length).toBeGreaterThan(
      name.length + 20,
    );
  });
});

describe('mfe_entry forms render the contract labels', () => {
  it('Signup has the four labelled fields and a Submit button', () => {
    mount(<Signup />);
    for (const label of [
      'First Name',
      'Last Name',
      'Email address',
      'Password',
    ]) {
      expect(screen.getByLabelText(label)).not.toBeNull();
    }
    expect(screen.getByRole('button', { name: 'Submit' })).not.toBeNull();
  });

  it('Login has email and password fields and a Submit button', () => {
    mount(<Login />);
    expect(screen.getByLabelText('Email address')).not.toBeNull();
    expect(screen.getByLabelText('Password')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Submit' })).not.toBeNull();
  });
});
