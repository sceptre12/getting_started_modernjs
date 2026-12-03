const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type SignupValues = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

export type LoginValues = { email: string; password: string };

export function isEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export function isSignupValid(values: SignupValues): boolean {
  return (
    values.firstName.trim() !== '' &&
    values.lastName.trim() !== '' &&
    isEmail(values.email) &&
    values.password !== ''
  );
}

export function isLoginValid(values: LoginValues): boolean {
  return isEmail(values.email) && values.password !== '';
}
