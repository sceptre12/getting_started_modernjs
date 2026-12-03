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

  it('anchors the email pattern at both ends and needs a local part', () => {
    expect(isEmail('ada lovelace@example.com')).toBe(false);
    expect(isEmail('ada@example.com trailing')).toBe(false);
    expect(isEmail('@example.com')).toBe(false);
    expect(isEmail('ada@@example.com')).toBe(false);
    expect(isEmail('not-an-email')).toBe(false);
  });

  it('ignores surrounding whitespace in an email', () => {
    expect(isEmail('  ada@example.com  ')).toBe(true);
  });

  it('requires every signup field', () => {
    expect(isSignupValid(good)).toBe(true);
    expect(isSignupValid({ ...good, firstName: '  ' })).toBe(false);
    expect(isSignupValid({ ...good, lastName: '' })).toBe(false);
    expect(isSignupValid({ ...good, lastName: '   ' })).toBe(false);
    expect(isSignupValid({ ...good, email: 'nope' })).toBe(false);
    expect(isSignupValid({ ...good, password: '' })).toBe(false);
  });

  it('requires email and password for login', () => {
    expect(isLoginValid({ email: good.email, password: 'x' })).toBe(true);
    expect(isLoginValid({ email: good.email, password: '' })).toBe(false);
    expect(isLoginValid({ email: '', password: 'x' })).toBe(false);
    expect(isLoginValid({ email: 'not-an-email', password: 'x' })).toBe(false);
    expect(isLoginValid({ email: 'nope', password: 'x' })).toBe(false);
  });
});
