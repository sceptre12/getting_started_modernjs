// Typed errors (contracts/storage.md ST-6, ST-13).

export class DuplicateEmailError extends Error {
  readonly code: 'duplicate-email';

  constructor() {
    super('That email is already in use');
    this.name = 'DuplicateEmailError';
    this.code = 'duplicate-email';
    Object.setPrototypeOf(this, DuplicateEmailError.prototype);
  }
}

export class ForbiddenActionError extends Error {
  readonly code: 'forbidden';

  constructor(message = 'This action is not allowed') {
    super(message);
    this.name = 'ForbiddenActionError';
    this.code = 'forbidden';
    Object.setPrototypeOf(this, ForbiddenActionError.prototype);
  }
}

// A row the write needs does not exist (for example a racing deletePost won).
export class NotFoundError extends Error {
  readonly code: 'not-found';

  constructor(what: string) {
    super(`${what} not found`);
    this.name = 'NotFoundError';
    this.code = 'not-found';
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }
}

export { ValidationError } from './validation-error';
