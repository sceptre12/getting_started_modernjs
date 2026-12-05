import { describe, expect, it } from 'vitest';
import {
  DEMO_EMAIL,
  clearSession,
  findUserByEmail,
  getSession,
  hashPassword,
  listUsers,
  seedDemoUser,
} from './index';
import { DEMO_PASSWORD } from './constants';

describe('seedDemoUser (ST-12)', () => {
  it('creates the demo user, hashes per DM-5, sets the session and resolves with it', async () => {
    const session = await seedDemoUser();
    const user = await findUserByEmail(DEMO_EMAIL);
    expect(user && user.firstName).toBe('Demo');
    expect(user && user.lastName).toBe('User');
    expect(user && user.passwordHash).toBe(await hashPassword(DEMO_PASSWORD));
    expect(session).toEqual({ userId: user && user.id });
    expect(getSession()).toEqual(session);
  });

  it('is idempotent: a second call reuses the user and sets the session again', async () => {
    const first = await seedDemoUser();
    clearSession();
    const second = await seedDemoUser();
    expect(second).toEqual(first);
    expect(getSession()).toEqual(first);
    expect((await listUsers()).length).toBe(1);
  });

  it('survives two calls started together', async () => {
    const [a, b] = await Promise.all([seedDemoUser(), seedDemoUser()]);
    expect(a).toEqual(b);
    expect((await listUsers()).length).toBe(1);
  });
});
