import { getAll, getAllByIndex, getRecord, putRecord } from './db';
import { emitChange } from './events';
import type { User } from './types';

export async function hashPassword(password: string): Promise<string> {
  const bytes = await new Blob([password]).arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), b =>
    b.toString(16).padStart(2, '0'),
  ).join('');
}

export type CreateUserInput = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

export async function createUser(
  input: CreateUserInput,
): Promise<User | 'EMAIL_IN_USE'> {
  const taken = await getAllByIndex<User>('users', 'email', input.email);
  if (taken.length > 0) {
    return 'EMAIL_IN_USE';
  }
  const user: User = {
    id: crypto.randomUUID(),
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    passwordHash: await hashPassword(input.password),
    createdAt: Date.now(),
  };
  await putRecord('users', user);
  emitChange({ store: 'users', op: 'put', id: user.id });
  return user;
}

export async function verifyLogin(
  email: string,
  password: string,
): Promise<User | null> {
  const [user] = await getAllByIndex<User>('users', 'email', email);
  if (!user) {
    return null;
  }
  return user.passwordHash === (await hashPassword(password)) ? user : null;
}

export async function getUser(id: string): Promise<User | undefined> {
  return getRecord<User>('users', id);
}

export async function listUsers(): Promise<User[]> {
  return getAll<User>('users');
}
