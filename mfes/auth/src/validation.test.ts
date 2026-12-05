import { describe, expect, it } from 'vitest';

import { isLoginValid, isSignupValid } from './validation';

const good = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  password: 'secret',
};

describe('auth validation (DM-4)', () => {
  it('accepts a complete signup', () => {
    expect(isSignupValid(good)).toBe(true);
  });

  it('rejects an empty or blank field', () => {
    expect(isSignupValid({ ...good, firstName: '' })).toBe(false);
    expect(isSignupValid({ ...good, lastName: '   ' })).toBe(false);
    expect(isSignupValid({ ...good, password: '' })).toBe(false);
  });

  it('rejects an invalid email', () => {
    expect(isSignupValid({ ...good, email: 'ada@example' })).toBe(false);
    expect(isSignupValid({ ...good, email: 'ada example@x.com' })).toBe(false);
    expect(isLoginValid({ email: 'nope', password: 'x' })).toBe(false);
  });

  it('accepts a complete login and rejects a missing password', () => {
    expect(isLoginValid({ email: 'ada@example.com', password: 'x' })).toBe(
      true,
    );
    expect(isLoginValid({ email: 'ada@example.com', password: '' })).toBe(
      false,
    );
  });
});
