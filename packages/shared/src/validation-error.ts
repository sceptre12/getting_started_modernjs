// Input that fails the required-field, email or file rules (DM-4, DM-6, DM-7).
export class ValidationError extends Error {
  readonly code: 'invalid';

  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
    this.code = 'invalid';
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}
