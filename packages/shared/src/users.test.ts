import { describe, expect, it } from 'vitest';
import {
  DuplicateEmailError,
  ValidationError,
  createUser,
  findUserByEmail,
  getUser,
  hashPassword,
  listUsers,
} from './index';

const input = {
  firstName: ' Ada ',
  lastName: 'Lovelace',
  email: ' Ada@Example.COM ',
  password: 'pw-1',
};

describe('users (DM-3, DM-4, DM-5, ST-8)', () => {
  it('creates a user with a lower-cased email and a SHA-256 hash', async () => {
    const user = await createUser(input);
    expect(user.firstName).toBe('Ada');
    expect(user.email).toBe('ada@example.com');
    expect(user.passwordHash).toBe(await hashPassword('pw-1'));
    expect(user.passwordHash).toMatch(/^[0-9a-f]{64}$/);
    expect(await getUser(user.id)).toEqual(user);
    expect(await findUserByEmail('ADA@example.com')).toEqual(user);
    expect(await listUsers()).toEqual([user]);
  });

  it('refuses a duplicate email, case-insensitively, through the email index', async () => {
    await createUser(input);
    const error = await createUser({
      ...input,
      email: 'ADA@example.com',
    }).catch(e => e);
    expect(error).toBeInstanceOf(DuplicateEmailError);
    expect(error.code).toBe('duplicate-email');
    expect((await listUsers()).length).toBe(1);
  });

  it('refuses empty fields and a bad email', async () => {
    await expect(
      createUser({ ...input, firstName: '  ' }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      createUser({ ...input, email: 'nope' }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(createUser({ ...input, password: '' })).rejects.toBeInstanceOf(
      ValidationError,
    );
  });

  it('returns undefined for an unknown email or id', async () => {
    expect(await findUserByEmail('none@example.com')).toBeUndefined();
    expect(await getUser('missing')).toBeUndefined();
  });
});
