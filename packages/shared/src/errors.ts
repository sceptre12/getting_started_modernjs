// Typed errors (contracts/storage.md ST-6, ST-13).

export class DuplicateEmailError extends Error {
  readonly code = 'duplicate-email' as const;
  constructor() {
    super('That email is already in use');
    this.name = 'DuplicateEmailError';
    Object.setPrototypeOf(this, DuplicateEmailError.prototype);
  }
}

export class ForbiddenActionError extends Error {
  readonly code = 'forbidden' as const;
  constructor(message = 'This action is not allowed') {
    super(message);
    this.name = 'ForbiddenActionError';
    Object.setPrototypeOf(this, ForbiddenActionError.prototype);
  }
}

// A row the write needs does not exist (for example a racing deletePost won).
export class NotFoundError extends Error {
  readonly code = 'not-found' as const;
  constructor(what: string) {
    super(`${what} not found`);
    this.name = 'NotFoundError';
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }
}

// Input that fails the required-field, email or file rules (DM-4, DM-6, DM-7).
export class ValidationError extends Error {
  readonly code = 'invalid' as const;
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}
