import { isValidEmail } from '@funglr/shared';

// DM-4: every required field is non-empty after trim and the email is valid.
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

export function isSignupValid(fields: SignupFields): boolean {
  return (
    fields.firstName.trim() !== '' &&
    fields.lastName.trim() !== '' &&
    fields.password.trim() !== '' &&
    isValidEmail(fields.email.trim())
  );
}

export function isLoginValid(fields: LoginFields): boolean {
  return fields.password.trim() !== '' && isValidEmail(fields.email.trim());
}
