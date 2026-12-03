import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Home from './Home';
import About from './About';
import Contact from './Contact';
import Signup from './Signup';
import Login from './Login';

describe('mfe_entry exposed modules', () => {
  it('renders mfe_entry/Home', () => {
    const { container } = render(<Home />);
    expect(
      container.querySelector('[data-remote="mfe_entry/Home"]'),
    ).not.toBeNull();
  });

  it('renders mfe_entry/About', () => {
    const { container } = render(<About />);
    expect(
      container.querySelector('[data-remote="mfe_entry/About"]'),
    ).not.toBeNull();
  });

  it('renders mfe_entry/Contact', () => {
    const { container } = render(<Contact />);
    expect(
      container.querySelector('[data-remote="mfe_entry/Contact"]'),
    ).not.toBeNull();
  });

  it('renders mfe_entry/Signup', () => {
    const { container } = render(<Signup />);
    expect(
      container.querySelector('[data-remote="mfe_entry/Signup"]'),
    ).not.toBeNull();
  });

  it('renders mfe_entry/Login', () => {
    const { container } = render(<Login />);
    expect(
      container.querySelector('[data-remote="mfe_entry/Login"]'),
    ).not.toBeNull();
  });
});
