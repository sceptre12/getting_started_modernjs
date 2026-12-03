import { afterEach, describe, expect, it } from 'vitest';
import { count, getAll, hashPassword } from '@funglr/contract';
import {
  authenticate,
  createUser,
  isLoginValid,
  isSignupValid,
  isValidEmail,
  normalizeEmail,
} from '../src/auth';
import { resetStorage } from './helpers';

afterEach(resetStorage);

const ADA = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'Ada@Example.com',
  password: 'correct horse',
};

describe('validity rules (8, 11)', () => {
  it('accepts local@domain.tld and rejects the rest', () => {
    for (const ok of ['a@b.co', ' a@b.co ', 'x.y+z@mail.example.org']) {
      expect(isValidEmail(ok), ok).toBe(true);
    }
    for (const bad of [
      '',
      'a',
      'a@b',
      'a@b.',
      '@b.co',
      'a b@c.de',
      'a@@b.co',
    ]) {
      expect(isValidEmail(bad), bad).toBe(false);
    }
  });

  it('signup needs all four fields and a valid email', () => {
    expect(isSignupValid(ADA)).toBe(true);
    expect(isSignupValid({ ...ADA, firstName: '  ' })).toBe(false);
    expect(isSignupValid({ ...ADA, lastName: '' })).toBe(false);
    expect(isSignupValid({ ...ADA, email: 'nope' })).toBe(false);
    expect(isSignupValid({ ...ADA, password: '' })).toBe(false);
  });

  it('login needs a valid email and a non-empty password', () => {
    expect(isLoginValid({ email: 'a@b.co', password: 'x' })).toBe(true);
    expect(isLoginValid({ email: 'a@b.co', password: '' })).toBe(false);
    expect(isLoginValid({ email: 'a@b', password: 'x' })).toBe(false);
  });

  it('lower-cases and trims emails', () => {
    expect(normalizeEmail('  Ada@Example.COM ')).toBe('ada@example.com');
  });
});

describe('createUser (9, 10, 14)', () => {
  it('creates the user with a lower-cased email and only a salted hash', async () => {
    const result = await createUser(ADA);
    expect(result.ok).toBe(true);
    const [stored] = await getAll('users');
    expect(stored.email).toBe('ada@example.com');
    expect(stored.firstName).toBe('Ada');
    expect(stored.passwordHash).toBe(
      await hashPassword(stored.salt, ADA.password),
    );
    expect(stored.passwordHash).toMatch(/^[0-9a-f]{64}$/);
    expect(Object.values(stored)).not.toContain(ADA.password);
    expect(JSON.stringify(stored)).not.toContain(ADA.password);
  });

  it('refuses a duplicate email in any case and creates nothing', async () => {
    await createUser(ADA);
    const again = await createUser({
      ...ADA,
      firstName: 'Eve',
      email: 'ADA@example.COM',
    });
    expect(again).toEqual({ ok: false, reason: 'duplicate-email' });
    expect(await count('users')).toBe(1);
    expect((await getAll('users'))[0].firstName).toBe('Ada');
  });

  it('gives equal passwords different hashes (per-user salt)', async () => {
    await createUser(ADA);
    await createUser({ ...ADA, email: 'other@example.com' });
    const [a, b] = await getAll('users');
    expect(a.passwordHash).not.toBe(b.passwordHash);
  });
});

describe('authenticate (12)', () => {
  it('returns the user for the right credentials, in any email case', async () => {
    await createUser(ADA);
    const user = await authenticate({
      email: 'ada@EXAMPLE.com',
      password: ADA.password,
    });
    expect(user?.firstName).toBe('Ada');
  });

  it('returns null for a wrong password or an unknown email', async () => {
    await createUser(ADA);
    expect(
      await authenticate({ email: ADA.email, password: 'wrong' }),
    ).toBeNull();
    expect(
      await authenticate({ email: 'nobody@example.com', password: 'x' }),
    ).toBeNull();
  });
});
