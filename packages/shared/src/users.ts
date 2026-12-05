import { transact } from './db';
import { DuplicateEmailError, ValidationError } from './errors';
import { hashPassword } from './hash';
import { newId } from './ids';
import { oldestFirst } from './sort';
import type { NewUserInput, User } from './types';
import { isValidEmail } from './validators';

export async function createUser(input: NewUserInput): Promise<User> {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const email = input.email.trim().toLowerCase();
  if (!firstName || !lastName || !input.password || !isValidEmail(email)) {
    throw new ValidationError('A required user field is empty or invalid');
  }
  const user: User = {
    id: newId(),
    firstName,
    lastName,
    email,
    passwordHash: await hashPassword(input.password),
    createdAt: Date.now(),
  };
  try {
    // Uniqueness is the `email` index (ST-8), not a read before the put.
    await transact(['users'], 'readwrite', ctx => ctx.put('users', user));
  } catch (error) {
    if ((error as { name?: string } | null)?.name === 'ConstraintError') {
      throw new DuplicateEmailError();
    }
    throw error;
  }
  return user;
}

export async function findUserByEmail(
  email: string,
): Promise<User | undefined> {
  const rows = await transact(['users'], 'readonly', ctx =>
    ctx.getAllByIndex<User>('users', 'email', email.trim().toLowerCase()),
  );
  return rows[0];
}

export function getUser(id: string): Promise<User | undefined> {
  return transact(['users'], 'readonly', ctx => ctx.get<User>('users', id));
}

export async function listUsers(): Promise<User[]> {
  const rows = await transact(['users'], 'readonly', ctx =>
    ctx.getAll<User>('users'),
  );
  return oldestFirst(rows, user => user.createdAt);
}
