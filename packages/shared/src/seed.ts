// Demo seed (ST-12): create or reuse the one demo user, then set the session.
import { DEMO_EMAIL, DEMO_PASSWORD } from './constants';
import { DuplicateEmailError } from './errors';
import { setSession } from './session';
import type { Session } from './types';
import { createUser, findUserByEmail } from './users';

export async function seedDemoUser(): Promise<Session> {
  let user = await findUserByEmail(DEMO_EMAIL);
  if (!user) {
    try {
      user = await createUser({
        firstName: 'Demo',
        lastName: 'User',
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
      });
    } catch (error) {
      if (!(error instanceof DuplicateEmailError)) {
        throw error;
      }
      user = await findUserByEmail(DEMO_EMAIL);
    }
  }
  if (!user) {
    throw new Error('Demo user could not be created');
  }
  setSession(user.id);
  return { userId: user.id };
}
