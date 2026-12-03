// The welcome MFE's auth rules (behaviours 8-12, 14): validity, duplicate
// email, password hashing and the credential check.
import {
  getAllByIndex,
  hashPassword,
  newId,
  newSalt,
  put,
  stamp,
  tx,
  type User,
} from '@funglr/contract';

/** D13: non-empty `local@domain.tld` with no spaces. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

/** Emails are stored and compared lower-cased (D13). */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export interface SignupFields {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface LoginFields {
  email: string;
  password: string;
}

/** Behaviour 8: all four fields filled and the email valid. */
export function isSignupValid(fields: SignupFields): boolean {
  return (
    fields.firstName.trim() !== '' &&
    fields.lastName.trim() !== '' &&
    fields.password !== '' &&
    isValidEmail(fields.email)
  );
}

/** Behaviour 11: a valid email and a non-empty password (D13). */
export function isLoginValid(fields: LoginFields): boolean {
  return fields.password !== '' && isValidEmail(fields.email);
}

export type CreateUserResult =
  | { ok: true; user: User }
  | { ok: false; reason: 'duplicate-email' };

/**
 * Behaviours 9, 10, 14: create the user unless the email is taken. The
 * duplicate check and the write share one transaction, so nothing is created
 * when the email exists. Only the salted SHA-256 hash is stored.
 */
export async function createUser(
  fields: SignupFields,
): Promise<CreateUserResult> {
  const email = normalizeEmail(fields.email);
  const salt = newSalt();
  const user: User = {
    id: newId(),
    firstName: fields.firstName.trim(),
    lastName: fields.lastName.trim(),
    email,
    salt,
    passwordHash: await hashPassword(salt, fields.password),
    createdAt: stamp(),
  };
  try {
    const taken = await tx(['users'], 'readwrite', async t => {
      const existing = await getAllByIndex('users', 'email', email, t);
      if (existing.length > 0) {
        return true;
      }
      await put('users', user, t);
      return false;
    });
    return taken
      ? { ok: false, reason: 'duplicate-email' }
      : { ok: true, user };
  } catch (error) {
    // The unique email index refused a concurrent duplicate.
    if (error instanceof DOMException && error.name === 'ConstraintError') {
      return { ok: false, reason: 'duplicate-email' };
    }
    throw error;
  }
}

/** Behaviour 12: the user whose email and password match, or null. */
export async function authenticate(fields: LoginFields): Promise<User | null> {
  const [user] = await getAllByIndex(
    'users',
    'email',
    normalizeEmail(fields.email),
  );
  if (!user) {
    return null;
  }
  const hash = await hashPassword(user.salt, fields.password);
  return hash === user.passwordHash ? user : null;
}
