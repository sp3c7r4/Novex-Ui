export type FieldErrors = Partial<
  Record<
    | "firstName"
    | "lastName"
    | "email"
    | "username"
    | "password"
    | "confirmPassword",
    string
  >
>;

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function validateSignIn(input: {
  email: string;
  password: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.email.trim()) errors.email = "Enter your email.";
  else if (!isEmail(input.email)) errors.email = "That email looks incomplete.";
  if (!input.password) errors.password = "Enter your password.";
  return errors;
}

export function validateSignUp(input: {
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.firstName.trim()) errors.firstName = "Enter your first name.";
  if (!input.lastName.trim()) errors.lastName = "Enter your last name.";
  if (!input.email.trim()) errors.email = "Enter your email.";
  else if (!isEmail(input.email)) errors.email = "That email looks incomplete.";

  const username = input.username.trim();
  if (!username) errors.username = "Choose a username.";
  else if (!/^[a-z0-9._]{3,24}$/i.test(username)) {
    errors.username =
      "3 to 24 characters, letters, numbers, dot or underscore.";
  }

  if (!input.password) errors.password = "Choose a password.";
  else if (input.password.length < 8) {
    errors.password = "Use at least 8 characters.";
  }
  if (input.confirmPassword !== input.password) {
    errors.confirmPassword = "Passwords do not match.";
  }
  return errors;
}
