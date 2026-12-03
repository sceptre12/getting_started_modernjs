import { describe, expect, it } from 'vitest';
import { isEmail, isLoginValid, isSignupValid } from './validation';

const good = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  password: 'secret',
};

describe('validation', () => {
  it('accepts a plain email and rejects malformed ones', () => {
    expect(isEmail('ada@example.com')).toBe(true);
    expect(isEmail('ada@example')).toBe(false);
    expect(isEmail('ada example.com')).toBe(false);
    expect(isEmail('')).toBe(false);
  });

  it('requires every signup field', () => {
    expect(isSignupValid(good)).toBe(true);
    expect(isSignupValid({ ...good, firstName: '  ' })).toBe(false);
    expect(isSignupValid({ ...good, lastName: '' })).toBe(false);
    expect(isSignupValid({ ...good, email: 'nope' })).toBe(false);
    expect(isSignupValid({ ...good, password: '' })).toBe(false);
  });

  it('requires email and password for login', () => {
    expect(isLoginValid({ email: good.email, password: 'x' })).toBe(true);
    expect(isLoginValid({ email: good.email, password: '' })).toBe(false);
    expect(isLoginValid({ email: '', password: 'x' })).toBe(false);
  });
});
